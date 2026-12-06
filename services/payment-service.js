import crypto from "node:crypto";
import { appUrl } from "@/lib/env";
import {
  AppError,
  conflict,
  forbidden,
  isDuplicateKey,
  notFound,
} from "@/lib/errors";
import { authorize } from "@/lib/policy";
import {
  createPaymentSession,
  sslcommerzConfig,
  validateTransaction,
} from "@/lib/sslcommerz";
import { connectDB } from "@/lib/db";
import Payment from "@/models/Payment";
import Parcel from "@/models/Parcel";

const MAX_ATTEMPTS = 5;
const VALID_STATUSES = ["VALID", "VALIDATED"];
const FAILED_STATUSES = ["FAILED", "EXPIRED", "UNATTEMPTED"];

function isObjectId(value) {
  return /^[a-f0-9]{24}$/i.test(String(value || ""));
}

function clip(value, max) {
  return String(value || "").trim().slice(0, max);
}

function createTranId() {
  return `PAY-${crypto.randomBytes(9).toString("hex").toUpperCase()}`;
}

function amountInPaisa(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}

async function findPayableParcel(actor, parcelId) {
  if (!isObjectId(parcelId)) {
    throw notFound("Parcel not found.");
  }

  await connectDB();

  const parcel = await Parcel.findById(parcelId)
    .populate({ path: "originBranch", select: "district" })
    .lean();

  if (!parcel) {
    throw notFound("Parcel not found.");
  }

  if (
    !actor ||
    actor.role !== "customer" ||
    String(parcel.customer) !== String(actor._id)
  ) {
    throw forbidden("You can only pay for your own parcels.");
  }

  if (parcel.paymentMethod !== "prepaid") {
    throw conflict(
      "This parcel is paid on delivery, so there is no online charge.",
    );
  }

  if (parcel.paymentStatus === "paid") {
    throw conflict("This parcel has already been paid.");
  }

  if (["cancelled", "delivered"].includes(parcel.status)) {
    throw conflict("This parcel can no longer be paid online.");
  }

  authorize(actor, "payment:initiate", parcel);

  return parcel;
}

async function createPendingPayment(parcel, actor) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      return await Payment.create({
        parcel: parcel._id,
        customer: actor._id,
        amount: parcel.charge.total,
        currency: "BDT",
        provider: "sslcommerz",
        tranId: createTranId(),
        status: "pending",
      });
    } catch (error) {
      if (isDuplicateKey(error)) {
        continue;
      }
      throw error;
    }
  }

  throw new AppError(
    "We could not create a payment attempt. Please try again.",
    503,
    "payment_id_unavailable",
  );
}

function sessionPayload(parcel, payment, actor, config) {
  const base = appUrl();

  return {
    store_id: config.storeId,
    store_passwd: config.storePassword,
    total_amount: Number(payment.amount).toFixed(2),
    currency: payment.currency,
    tran_id: payment.tranId,
    success_url: `${base}/api/payments/sslcommerz/success`,
    fail_url: `${base}/api/payments/sslcommerz/fail`,
    cancel_url: `${base}/api/payments/sslcommerz/cancel`,
    ipn_url: `${base}/api/payments/sslcommerz/ipn`,
    cus_name: clip(actor.name, 50),
    cus_email: clip(actor.email, 50),
    cus_add1: clip(parcel.receiver.address, 50),
    cus_city: clip(parcel.originBranch?.district || "Dhaka", 50),
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: clip(actor.phone || parcel.receiver.phone, 20),
    shipping_method: "NO",
    num_of_item: 1,
    product_name: clip(`Courier delivery ${parcel.trackingId}`, 255),
    product_category: "courier",
    product_profile: "general",
    value_a: String(parcel._id),
    value_b: String(payment._id),
  };
}

export async function initiatePayment(actor, parcelId) {
  const parcel = await findPayableParcel(actor, parcelId);
  const config = sslcommerzConfig();
  const amount = Number(parcel.charge?.total);

  if (!Number.isInteger(amount) || amount <= 0) {
    throw new AppError(
      "This parcel does not have a payable delivery charge.",
      422,
      "payment_amount_invalid",
    );
  }

  if (await Payment.exists({ parcel: parcel._id, status: "paid" })) {
    throw conflict("This parcel has already been paid.");
  }

  const payment = await createPendingPayment(parcel, actor);
  let session;

  try {
    session = await createPaymentSession(
      sessionPayload(parcel, payment, actor, config),
    );
  } catch (error) {
    await Payment.updateOne(
      { _id: payment._id },
      {
        $set: {
          status: "failed",
          failureReason: clip(error?.message || "Payment gateway unavailable.", 255),
        },
      },
    );
    throw error;
  }

  if (!session?.GatewayPageURL) {
    await Payment.updateOne(
      { _id: payment._id },
      {
        $set: {
          status: "failed",
          failureReason: "The payment gateway did not return a checkout URL.",
        },
      },
    );
    throw new AppError(
      "We could not start the payment. Please try again.",
      502,
      "payment_start_failed",
    );
  }

  await Payment.updateOne(
    { _id: payment._id, status: "pending" },
    { $set: { rawInit: session } },
  );

  return {
    paymentId: String(payment._id),
    gatewayUrl: session.GatewayPageURL,
    tranId: payment.tranId,
  };
}

async function reconcilePaidParcel(payment) {
  const parcel = await Parcel.findById(payment.parcel)
    .select("status paymentStatus")
    .lean();

  if (!parcel) {
    return null;
  }

  if (parcel.paymentStatus === "paid") {
    return parcel;
  }

  if (parcel.status === "cancelled") {
    await Parcel.updateOne(
      { _id: payment.parcel, paymentStatus: { $ne: "paid" } },
      { $set: { refundPending: true } },
    );
    return parcel;
  }

  await Parcel.updateOne(
    { _id: payment.parcel, paymentStatus: "unpaid" },
    { $set: { paymentStatus: "paid" } },
  );

  return parcel;
}

async function cancelOtherPending(payment) {
  await Payment.updateMany(
    {
      parcel: payment.parcel,
      _id: { $ne: payment._id },
      status: "pending",
    },
    {
      $set: {
        status: "cancelled",
        failureReason: "Another payment for this parcel was confirmed.",
      },
    },
  );
}

function failureStatus(value) {
  if (value === "CANCELLED") {
    return "cancelled";
  }
  if (FAILED_STATUSES.includes(value)) {
    return "failed";
  }
  return null;
}

function validationMatches(payment, validation, config) {
  const status = String(validation?.status || "")
    .trim()
    .toUpperCase();

  if (!VALID_STATUSES.includes(status)) {
    return false;
  }

  if (String(validation?.tran_id || "") !== payment.tranId) {
    return false;
  }

  if (
    String(validation?.currency || "")
      .trim()
      .toUpperCase() !== "BDT"
  ) {
    return false;
  }

  if (
    validation?.store_id &&
    String(validation.store_id) !== config.storeId
  ) {
    return false;
  }

  const expected = amountInPaisa(payment.amount);
  const actual = amountInPaisa(validation?.amount);

  return expected !== null && actual !== null && expected === actual;
}

export async function handlePaymentCallback(payload) {
  await connectDB();

  const tranId = String(payload?.tran_id || "").trim();

  if (!tranId) {
    return { outcome: "ignored", parcelId: null };
  }

  const payment = await Payment.findOne({ tranId });

  if (!payment) {
    return { outcome: "ignored", parcelId: null };
  }

  const parcelId = String(payment.parcel);

  if (payment.status === "paid") {
    await reconcilePaidParcel(payment);
    await cancelOtherPending(payment);
    return { outcome: "paid", parcelId };
  }

  const parcel = await Parcel.findById(payment.parcel)
    .select("status paymentStatus")
    .lean();

  if (!parcel) {
    return { outcome: "ignored", parcelId: null };
  }

  if (parcel.paymentStatus === "paid") {
    return { outcome: "paid", parcelId };
  }

  const callbackStatus = String(payload?.status || "")
    .trim()
    .toUpperCase();
  const failedStatus = failureStatus(callbackStatus);

  if (failedStatus) {
    await Payment.updateOne(
      { _id: payment._id, status: "pending" },
      {
        $set: {
          status: failedStatus,
          failureReason: `SSLCommerz reported ${callbackStatus}.`,
        },
      },
    );
    return { outcome: failedStatus, parcelId };
  }

  const valId = String(payload?.val_id || "").trim();

  if (!valId) {
    return { outcome: "invalid", parcelId };
  }

  const config = sslcommerzConfig();

  if (payload?.store_id && String(payload.store_id) !== config.storeId) {
    return { outcome: "invalid", parcelId };
  }

  const validation = await validateTransaction(valId);

  if (!validationMatches(payment, validation, config)) {
    return { outcome: "invalid", parcelId };
  }

  const paidAt = new Date();
  let claimed;

  try {
    claimed = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $ne: "paid" } },
      {
        $set: {
          status: "paid",
          valId,
          bankTranId: validation.bank_tran_id || payload.bank_tran_id || null,
          cardType: validation.card_type || payload.card_type || null,
          failureReason: null,
          rawValidation: validation,
          paidAt,
        },
      },
      { new: true },
    );
  } catch (error) {
    if (isDuplicateKey(error)) {
      await Payment.updateOne(
        { _id: payment._id, status: { $ne: "paid" } },
        {
          $set: {
            status: "failed",
            failureReason: "Another payment for this parcel was confirmed.",
          },
        },
      );
      await reconcilePaidParcel(payment);
      await cancelOtherPending(payment);
      return { outcome: "paid", parcelId };
    }
    throw error;
  }

  if (!claimed) {
    const current = await Payment.findById(payment._id).lean();

    if (current?.status === "paid") {
      await reconcilePaidParcel(current);
      return { outcome: "paid", parcelId };
    }

    return { outcome: "ignored", parcelId };
  }

  await reconcilePaidParcel(claimed);
  await cancelOtherPending(claimed);

  return { outcome: "paid", parcelId };
}
