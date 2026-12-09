const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const DEMO_PASSWORD = "secret123";
const DEMO_TRACKING_PATTERN = /^DEMO/;
const DEMO_TRANSACTION_PATTERN = /^PAY-DEMO/;
const DEMO_TRACKING_IDS = [
  "DEMO00000001",
  "DEMO00000002",
  "DEMO00000003",
  "DEMO00000004",
  "DEMO00000005",
  "DEMO00000006",
  "DEMO00000007",
  "DEMO00000008",
  "DEMO00000009",
];

const PRICING = {
  dhakaToDhakaBase: 60,
  otherBase: 120,
  baseWeightKg: 1,
  extraPerKg: 20,
  sameDistrictEtaDays: 1,
  otherEtaDays: 2,
};

const PARCEL_STATUSES = [
  "booked",
  "received_at_origin",
  "in_transit",
  "received_at_destination",
  "out_for_delivery",
  "delivered",
  "failed",
  "cancelled",
];

const FAILURE_REASONS = [
  "recipient_unavailable",
  "wrong_address",
  "recipient_refused",
  "phone_unreachable",
  "other",
];

const FAILURE_REASON_LABELS = {
  recipient_unavailable: "Recipient unavailable",
  wrong_address: "Wrong address",
  recipient_refused: "Recipient refused",
  phone_unreachable: "Phone unreachable",
  other: "Other",
};

const BRANCHES = [
  {
    code: "DHK-01",
    name: "Dhaka Central",
    division: "Dhaka",
    district: "Dhaka",
    address: "12 Motijheel C/A, Dhaka 1000",
    phone: "01700000001",
    location: { lat: 23.7337, lng: 90.4172 },
    isActive: true,
  },
  {
    code: "CTG-01",
    name: "Chattogram Hub",
    division: "Chattogram",
    district: "Chattogram",
    address: "45 Agrabad C/A, Chattogram 4100",
    phone: "01700000002",
    location: { lat: 22.3569, lng: 91.7832 },
    isActive: true,
  },
  {
    code: "KHL-01",
    name: "Khulna Depot",
    division: "Khulna",
    district: "Khulna",
    address: "8 KDA Avenue, Khulna 9100",
    phone: "01700000003",
    location: { lat: 22.8456, lng: 89.5403 },
    isActive: true,
  },
  {
    code: "RAJ-01",
    name: "Rajshahi Depot",
    division: "Rajshahi",
    district: "Rajshahi",
    address: "21 Shaheb Bazar, Rajshahi 6100",
    phone: "01700000004",
    location: { lat: 24.3745, lng: 88.6042 },
    isActive: true,
  },
  {
    code: "SYL-01",
    name: "Sylhet Depot",
    division: "Sylhet",
    district: "Sylhet",
    address: "5 Zindabazar, Sylhet 3100",
    phone: "01700000005",
    location: { lat: 24.8949, lng: 91.8687 },
    isActive: true,
  },
  {
    code: "BAR-01",
    name: "Barishal Depot",
    division: "Barishal",
    district: "Barishal",
    address: "17 Sadar Road, Barishal 8200",
    phone: "01700000006",
    location: { lat: 22.701, lng: 90.3535 },
    isActive: true,
  },
  {
    code: "MYM-01",
    name: "Mymensingh Depot",
    division: "Mymensingh",
    district: "Mymensingh",
    address: "9 Ganginarpar, Mymensingh 2200",
    phone: "01700000007",
    location: { lat: 24.7471, lng: 90.4203 },
    isActive: true,
  },
  {
    code: "RNG-01",
    name: "Rangpur Depot",
    division: "Rangpur",
    district: "Rangpur",
    address: "3 Station Road, Rangpur 5400",
    phone: "01700000008",
    location: { lat: 25.7439, lng: 89.2752 },
    isActive: false,
  },
];

const USERS = [
  {
    email: "admin@handoff.test",
    name: "Nadia Admin",
    role: "admin",
    phone: "01700000101",
    branchCode: null,
  },
  {
    email: "operator@handoff.test",
    name: "Rafiq Hasan",
    role: "operator",
    phone: "01700000102",
    branchCode: "DHK-01",
  },
  {
    email: "operator.ctg@handoff.test",
    name: "Nusrat Jahan",
    role: "operator",
    phone: "01700000103",
    branchCode: "CTG-01",
  },
  {
    email: "customer@handoff.test",
    name: "Ayesha Rahman",
    role: "customer",
    phone: "01700000104",
    branchCode: null,
  },
];

const PARCELS = [
  {
    trackingId: "DEMO00000001",
    originCode: "DHK-01",
    destinationCode: "DHK-01",
    status: "booked",
    paymentMethod: "prepaid",
    paymentStatus: "unpaid",
    weightKg: 1,
    productAmount: 0,
    ageHours: 3,
    receiverName: "Sumaiya Akter",
    receiverPhone: "01811000011",
    receiverAddress: "House 14, Road 6, Dhanmondi, Dhaka",
  },
  {
    trackingId: "DEMO00000002",
    originCode: "DHK-01",
    destinationCode: "CTG-01",
    status: "received_at_origin",
    paymentMethod: "prepaid",
    paymentStatus: "unpaid",
    weightKg: 2.5,
    productAmount: 0,
    ageHours: 5,
    receiverName: "Tanvir Ahmed",
    receiverPhone: "01811000012",
    receiverAddress: "Plot 7, CDA Avenue, Chattogram",
  },
  {
    trackingId: "DEMO00000003",
    originCode: "DHK-01",
    destinationCode: "CTG-01",
    status: "in_transit",
    paymentMethod: "prepaid",
    paymentStatus: "paid",
    weightKg: 1.2,
    productAmount: 0,
    ageHours: 20,
    failedAttempt: true,
    receiverName: "Farhana Islam",
    receiverPhone: "01811000013",
    receiverAddress: "22 Nasirabad, Chattogram",
  },
  {
    trackingId: "DEMO00000004",
    originCode: "RAJ-01",
    destinationCode: "DHK-01",
    status: "received_at_destination",
    paymentMethod: "prepaid",
    paymentStatus: "paid",
    weightKg: 3,
    productAmount: 0,
    ageHours: 32,
    receiverName: "Mizanur Rahman",
    receiverPhone: "01811000014",
    receiverAddress: "55 Mirpur 10, Dhaka",
  },
  {
    trackingId: "DEMO00000005",
    originCode: "DHK-01",
    destinationCode: "CTG-01",
    status: "out_for_delivery",
    paymentMethod: "cod",
    paymentStatus: "na",
    weightKg: 1.5,
    productAmount: 750,
    ageHours: 36,
    receiverName: "Sadia Sultana",
    receiverPhone: "01811000015",
    receiverAddress: "18 Khulshi, Chattogram",
  },
  {
    trackingId: "DEMO00000006",
    originCode: "DHK-01",
    destinationCode: "CTG-01",
    status: "delivered",
    paymentMethod: "cod",
    paymentStatus: "na",
    weightKg: 2,
    productAmount: 1250,
    ageHours: 40,
    receiverName: "Imran Hossain",
    receiverPhone: "01811000016",
    receiverAddress: "9 Halishahar, Chattogram",
  },
  {
    trackingId: "DEMO00000007",
    originCode: "SYL-01",
    destinationCode: "DHK-01",
    status: "failed",
    paymentMethod: "cod",
    paymentStatus: "na",
    weightKg: 1,
    productAmount: 0,
    ageHours: 42,
    failureReason: "recipient_unavailable",
    failureNote: "Receiver did not answer after two visits.",
    receiverName: "Rezaul Karim",
    receiverPhone: "01811000017",
    receiverAddress: "31 Uttara Sector 7, Dhaka",
  },
  {
    trackingId: "DEMO00000008",
    originCode: "KHL-01",
    destinationCode: "DHK-01",
    status: "cancelled",
    paymentMethod: "prepaid",
    paymentStatus: "paid",
    weightKg: 1,
    productAmount: 0,
    ageHours: 26,
    receiverName: "Nabila Chowdhury",
    receiverPhone: "01811000018",
    receiverAddress: "42 Bashundhara R/A, Dhaka",
  },
  {
    trackingId: "DEMO00000009",
    originCode: "DHK-01",
    destinationCode: "MYM-01",
    status: "delivered",
    paymentMethod: "prepaid",
    paymentStatus: "paid",
    weightKg: 1.5,
    productAmount: 0,
    ageHours: 44,
    receiverName: "Shafiqul Alam",
    receiverPhone: "01811000019",
    receiverAddress: "6 Charpara, Mymensingh",
  },
];

const EVENT_OFFSETS = {
  booked: 0,
  received_at_origin: 3,
  in_transit: 18,
  received_at_destination: 30,
  out_for_delivery: 34,
  delivered: 38,
  failed: 38,
  cancelled: 2,
};

function loadEnvFile(file) {
  if (!fs.existsSync(file)) {
    return;
  }
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const separator = trimmed.indexOf("=");
    if (separator === -1) {
      continue;
    }
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function hoursAfter(date, hours) {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

function calculateCharge(originDistrict, destinationDistrict, weightKg) {
  const billableKg = Math.max(PRICING.baseWeightKg, Math.ceil(weightKg));
  const isDhakaToDhaka =
    originDistrict === "Dhaka" && destinationDistrict === "Dhaka";
  const base = isDhakaToDhaka
    ? PRICING.dhakaToDhakaBase
    : PRICING.otherBase;
  const extraKg = Math.max(0, billableKg - PRICING.baseWeightKg);
  const extraCharge = extraKg * PRICING.extraPerKg;

  return {
    base,
    billableKg,
    extraKg,
    extraCharge,
    total: base + extraCharge,
  };
}

function estimateDeliveryDate(bookedAt, originDistrict, destinationDistrict) {
  const days =
    originDistrict === destinationDistrict
      ? PRICING.sameDistrictEtaDays
      : PRICING.otherEtaDays;
  const date = new Date(bookedAt);
  date.setDate(date.getDate() + days);
  return date;
}

function buildStatusPath(spec) {
  if (spec.status === "booked") {
    return ["booked"];
  }

  if (spec.status === "received_at_origin") {
    return ["booked", "received_at_origin"];
  }

  if (spec.status === "in_transit") {
    return ["booked", "received_at_origin", "in_transit"];
  }

  if (spec.status === "received_at_destination") {
    return [
      "booked",
      "received_at_origin",
      "in_transit",
      "received_at_destination",
    ];
  }

  if (spec.status === "cancelled") {
    return ["booked", "cancelled"];
  }

  const sameBranch = spec.originCode === spec.destinationCode;
  const path = ["booked", "received_at_origin"];

  if (!sameBranch) {
    path.push("in_transit", "received_at_destination");
  }

  path.push("out_for_delivery");

  if (spec.status === "delivered" || spec.status === "failed") {
    path.push(spec.status);
  }

  return path;
}

function branchForEvent(status, origin, destination) {
  if (status === "booked" || status === "received_at_origin") {
    return origin;
  }
  if (status === "in_transit") {
    return null;
  }
  if (status === "cancelled") {
    return origin;
  }
  return destination;
}

function noteForEvent(status, spec, origin, destination, cashDue) {
  if (status === "booked") {
    return `Parcel booked at ${origin.code}.`;
  }
  if (status === "received_at_origin") {
    return `Received at ${origin.code}.`;
  }
  if (status === "in_transit") {
    return `Dispatched from ${origin.code} to ${destination.code}.`;
  }
  if (status === "received_at_destination") {
    return `Received at ${destination.code}.`;
  }
  if (status === "out_for_delivery") {
    return `Out for delivery from ${destination.code}.`;
  }
  if (status === "delivered") {
    return spec.paymentMethod === "cod"
      ? `Delivered at ${destination.code}. Cash collected BDT ${cashDue}.`
      : `Delivered at ${destination.code}. Prepaid charge settled.`;
  }
  if (status === "failed") {
    const reason =
      FAILURE_REASON_LABELS[spec.failureReason] || "Other";
    return spec.failureNote
      ? `Delivery failed: ${reason}. ${spec.failureNote}`
      : `Delivery failed: ${reason}.`;
  }
  return "Cancelled by the customer.";
}

function buildTimeline(spec, origin, destination, usersByEmail, usersByBranch, admin) {
  const customer = usersByEmail.get("customer@handoff.test");
  const fallbackActor = admin || { _id: null, role: "system" };
  const path = buildStatusPath(spec);
  const cashDue =
    spec.paymentMethod === "cod"
      ? calculateCharge(
          origin.district,
          destination.district,
          spec.weightKg,
        ).total + spec.productAmount
      : 0;

  return path.map((status) => {
    const at = hoursAfter(spec.createdAt, EVENT_OFFSETS[status]);
    const branch = branchForEvent(status, origin, destination);
    let actor = customer;
    let actorRole = "customer";

    if (status !== "booked" && status !== "cancelled") {
      const actorBranch =
        status === "in_transit" ? origin : branchForEvent(status, origin, destination);
      actor = usersByBranch.get(String(actorBranch._id)) || fallbackActor;
      actorRole = actor.role;
    }

    return {
      status,
      branch,
      actor,
      actorRole,
      note: noteForEvent(status, spec, origin, destination, cashDue),
      at,
    };
  });
}

function createSchemas() {
  const userSchema = new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254,
      },
      passwordHash: { type: String, select: false },
      googleId: { type: String, unique: true, sparse: true },
      role: {
        type: String,
        required: true,
        enum: ["customer", "operator", "admin"],
        default: "customer",
      },
      status: {
        type: String,
        required: true,
        enum: ["active", "suspended", "deactivated"],
        default: "active",
      },
      phone: { type: String, trim: true, default: null },
      picture: { type: String, trim: true, maxlength: 500, default: null },
      branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Branch",
        default: null,
      },
      sessionVersion: { type: Number, default: 0 },
    },
    { timestamps: true },
  );

  const branchSchema = new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      code: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true,
        maxlength: 12,
      },
      division: { type: String, required: true },
      district: { type: String, required: true },
      address: { type: String, required: true, trim: true, maxlength: 200 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
      location: {
        lat: { type: Number, min: -90, max: 90 },
        lng: { type: Number, min: -180, max: 180 },
      },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true },
  );

  const chargeSchema = new mongoose.Schema(
    {
      base: { type: Number, required: true, min: 0 },
      billableKg: { type: Number, required: true, min: 1 },
      extraKg: { type: Number, required: true, min: 0 },
      extraCharge: { type: Number, required: true, min: 0 },
      total: { type: Number, required: true, min: 0 },
    },
    { _id: false },
  );

  const failureSchema = new mongoose.Schema(
    {
      reason: { type: String, enum: FAILURE_REASONS },
      note: { type: String, trim: true, maxlength: 500 },
    },
    { _id: false },
  );

  const codSchema = new mongoose.Schema(
    {
      amountDue: { type: Number, default: 0, min: 0 },
      collected: { type: Number, default: 0, min: 0 },
      collectedAt: { type: Date, default: null },
      collectedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    },
    { _id: false },
  );

  const parcelSchema = new mongoose.Schema(
    {
      trackingId: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true,
        maxlength: 12,
      },
      customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      originBranch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Branch",
        required: true,
      },
      destinationBranch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Branch",
        required: true,
      },
      currentBranch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Branch",
        default: null,
      },
      receiver: {
        name: { type: String, required: true, trim: true, maxlength: 80 },
        phone: { type: String, required: true, trim: true, maxlength: 20 },
        address: { type: String, required: true, trim: true, maxlength: 200 },
      },
      weightKg: { type: Number, required: true, min: 0.1, max: 50 },
      paymentMethod: {
        type: String,
        required: true,
        enum: ["prepaid", "cod"],
      },
      paymentStatus: {
        type: String,
        required: true,
        enum: ["unpaid", "paid", "na"],
        default: "unpaid",
      },
      productAmount: {
        type: Number,
        default: 0,
        min: 0,
        validate: {
          validator: Number.isInteger,
          message: "Product amount must be a whole taka amount.",
        },
      },
      charge: { type: chargeSchema, required: true },
      status: {
        type: String,
        required: true,
        enum: PARCEL_STATUSES,
        default: "booked",
      },
      estimatedDeliveryDate: { type: Date, required: true },
      failure: { type: failureSchema, default: null },
      cod: { type: codSchema, default: () => ({}) },
      refundPending: { type: Boolean, default: false },
      deliveredAt: { type: Date, default: null },
      cancelledAt: { type: Date, default: null },
      cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    },
    { timestamps: true },
  );

  const paymentSchema = new mongoose.Schema(
    {
      parcel: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Parcel",
        required: true,
      },
      customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      amount: {
        type: Number,
        required: true,
        min: 0,
        validate: {
          validator: Number.isInteger,
          message: "Payment amount must be a whole taka amount.",
        },
      },
      currency: {
        type: String,
        required: true,
        uppercase: true,
        trim: true,
        default: "BDT",
      },
      provider: {
        type: String,
        required: true,
        enum: ["sslcommerz"],
        default: "sslcommerz",
      },
      tranId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        maxlength: 30,
      },
      status: {
        type: String,
        required: true,
        enum: ["pending", "paid", "failed", "cancelled"],
        default: "pending",
      },
      valId: { type: String, trim: true, default: null },
      bankTranId: { type: String, trim: true, default: null },
      cardType: { type: String, trim: true, default: null },
      failureReason: { type: String, trim: true, maxlength: 255, default: null },
      rawInit: { type: mongoose.Schema.Types.Mixed, default: null },
      rawValidation: { type: mongoose.Schema.Types.Mixed, default: null },
      paidAt: { type: Date, default: null },
    },
    { timestamps: true },
  );

  paymentSchema.index(
    { parcel: 1 },
    { unique: true, partialFilterExpression: { status: "paid" } },
  );

  const codCollectionSchema = new mongoose.Schema(
    {
      parcel: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Parcel",
        required: true,
      },
      branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Branch",
        required: true,
      },
      operator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      amountDue: { type: Number, required: true, min: 0 },
      amountCollected: { type: Number, required: true, min: 0 },
      at: { type: Date, required: true, default: Date.now },
    },
    { timestamps: false },
  );

  const trackingEventSchema = new mongoose.Schema(
    {
      parcel: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Parcel",
        required: true,
      },
      status: {
        type: String,
        required: true,
        enum: PARCEL_STATUSES,
      },
      branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Branch",
        default: null,
      },
      actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      actorRole: {
        type: String,
        required: true,
        enum: ["customer", "operator", "admin", "system"],
      },
      note: { type: String, trim: true, maxlength: 200, default: "" },
      at: { type: Date, default: Date.now },
    },
    { timestamps: false },
  );

  return {
    User: mongoose.models.User || mongoose.model("User", userSchema),
    Branch: mongoose.models.Branch || mongoose.model("Branch", branchSchema),
    Parcel: mongoose.models.Parcel || mongoose.model("Parcel", parcelSchema),
    Payment: mongoose.models.Payment || mongoose.model("Payment", paymentSchema),
    CodCollection:
      mongoose.models.CodCollection ||
      mongoose.model("CodCollection", codCollectionSchema),
    TrackingEvent:
      mongoose.models.TrackingEvent ||
      mongoose.model("TrackingEvent", trackingEventSchema),
  };
}

async function main() {
  loadEnvFile(path.join(process.cwd(), ".env.local"));
  loadEnvFile(path.join(process.cwd(), ".env"));

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    fail("MONGODB_URI is not set. Add it to .env.local or export it.");
  }

  const adminPassword = String(process.env.SEED_ADMIN_PASSWORD || "");

  if (adminPassword) {
    if (adminPassword.length < 8 || adminPassword.length > 72) {
      fail("SEED_ADMIN_PASSWORD must be between 8 and 72 characters.");
    }
    if (!/[A-Za-z]/.test(adminPassword) || !/\d/.test(adminPassword)) {
      fail("SEED_ADMIN_PASSWORD must include at least one letter and one number.");
    }
  }

  const models = createSchemas();
  const { User, Branch, Parcel, Payment, CodCollection, TrackingEvent } = models;

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });

  const demoPasswordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const adminPasswordHash = adminPassword
    ? await bcrypt.hash(adminPassword, 12)
    : null;

  const branchesByCode = new Map();

  for (const branch of BRANCHES) {
    const record = await Branch.findOneAndUpdate(
      { code: branch.code },
      {
        $set: {
          name: branch.name,
          division: branch.division,
          district: branch.district,
          address: branch.address,
          phone: branch.phone,
          location: branch.location,
          isActive: branch.isActive,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    branchesByCode.set(branch.code, record);
  }

  const usersByEmail = new Map();
  const usersByBranch = new Map();

  for (const user of USERS) {
    const isAdmin = user.role === "admin";

    if (isAdmin && !adminPasswordHash) {
      continue;
    }

    const branch = user.branchCode
      ? branchesByCode.get(user.branchCode)
      : null;

    const record = await User.findOneAndUpdate(
      { email: user.email },
      {
        $set: {
          name: user.name,
          role: user.role,
          status: "active",
          phone: user.phone,
          picture: null,
          branch: branch ? branch._id : null,
          passwordHash: isAdmin ? adminPasswordHash : demoPasswordHash,
        },
        $inc: { sessionVersion: 1 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    usersByEmail.set(user.email, record);

    if (branch && user.role === "operator") {
      usersByBranch.set(String(branch._id), record);
    }
  }

  const admin = usersByEmail.get("admin@handoff.test");
  const customer = usersByEmail.get("customer@handoff.test");

  const oldDemoParcels = await Parcel.find({
    trackingId: DEMO_TRACKING_PATTERN,
  })
    .select("_id")
    .lean();
  const oldDemoParcelIds = oldDemoParcels.map((parcel) => parcel._id);

  await Payment.deleteMany({
    $or: [
      { parcel: { $in: oldDemoParcelIds } },
      { tranId: DEMO_TRANSACTION_PATTERN },
    ],
  });
  await CodCollection.deleteMany({ parcel: { $in: oldDemoParcelIds } });
  await TrackingEvent.collection.deleteMany({
    parcel: { $in: oldDemoParcelIds },
  });
  await Parcel.deleteMany({ trackingId: DEMO_TRACKING_PATTERN });

  let paymentSequence = 0;

  function nextTranId() {
    paymentSequence += 1;
    return `PAY-DEMO${String(paymentSequence).padStart(8, "0")}`;
  }

  for (const spec of PARCELS) {
    const origin = branchesByCode.get(spec.originCode);
    const destination = branchesByCode.get(spec.destinationCode);
    const createdAt = hoursAgo(spec.ageHours);
    const charge = calculateCharge(
      origin.district,
      destination.district,
      spec.weightKg,
    );
    const estimatedDeliveryDate = estimateDeliveryDate(
      createdAt,
      origin.district,
      destination.district,
    );
    const cashDue =
      spec.paymentMethod === "cod"
        ? charge.total + spec.productAmount
        : 0;
    const timeline = buildTimeline(
      { ...spec, createdAt },
      origin,
      destination,
      usersByEmail,
      usersByBranch,
      admin,
    );
    const lastEvent = timeline[timeline.length - 1];
    const deliveredAt =
      spec.status === "delivered" ? lastEvent.at : null;
    const cancelledAt =
      spec.status === "cancelled" ? lastEvent.at : null;
    const collectedAt =
      spec.status === "delivered" && spec.paymentMethod === "cod"
        ? lastEvent.at
        : null;
    const collectedBy = collectedAt
      ? usersByBranch.get(String(destination._id)) || admin || null
      : null;
    const currentBranch =
      spec.status === "in_transit"
        ? null
        : spec.status === "booked" ||
            spec.status === "received_at_origin" ||
            spec.status === "cancelled"
          ? origin._id
          : destination._id;

    const parcel = await Parcel.create({
      trackingId: spec.trackingId,
      customer: customer._id,
      createdBy: customer._id,
      originBranch: origin._id,
      destinationBranch: destination._id,
      currentBranch,
      receiver: {
        name: spec.receiverName,
        phone: spec.receiverPhone,
        address: spec.receiverAddress,
      },
      weightKg: spec.weightKg,
      paymentMethod: spec.paymentMethod,
      paymentStatus: spec.paymentStatus,
      productAmount: spec.productAmount,
      charge,
      status: spec.status,
      estimatedDeliveryDate,
      failure:
        spec.status === "failed"
          ? {
              reason: spec.failureReason,
              note: spec.failureNote,
            }
          : null,
      cod: {
        amountDue: cashDue,
        collected: collectedAt ? cashDue : 0,
        collectedAt,
        collectedBy: collectedBy ? collectedBy._id : null,
      },
      refundPending:
        spec.status === "cancelled" && spec.paymentStatus === "paid",
      deliveredAt,
      cancelledAt,
      cancelledBy: cancelledAt ? customer._id : null,
      createdAt,
      updatedAt: lastEvent.at,
    });

    await TrackingEvent.insertMany(
      timeline.map((event) => ({
        parcel: parcel._id,
        status: event.status,
        branch: event.branch ? event.branch._id : null,
        actor: event.actor ? event.actor._id : null,
        actorRole: event.actorRole,
        note: event.note,
        at: event.at,
      })),
    );

    if (spec.paymentMethod === "prepaid") {
      const paidAt = hoursAfter(createdAt, 2);

      if (spec.failedAttempt) {
        await Payment.create({
          parcel: parcel._id,
          customer: customer._id,
          amount: charge.total,
          currency: "BDT",
          provider: "sslcommerz",
          tranId: nextTranId(),
          status: "failed",
          failureReason: "The bank declined the card.",
          createdAt: hoursAfter(createdAt, 1),
        });
      }

      if (spec.paymentStatus === "paid") {
        const paidTranId = nextTranId();

        await Payment.create({
          parcel: parcel._id,
          customer: customer._id,
          amount: charge.total,
          currency: "BDT",
          provider: "sslcommerz",
          tranId: paidTranId,
          status: "paid",
          valId: `DEMO-VAL-${spec.trackingId}`,
          bankTranId: `DEMO-BANK-${spec.trackingId}`,
          cardType: "VISA",
          rawValidation: {
            status: "VALID",
            tran_id: paidTranId,
            amount: charge.total,
            currency: "BDT",
          },
          paidAt,
          createdAt: hoursAfter(createdAt, 1.5),
        });
      } else {
        await Payment.create({
          parcel: parcel._id,
          customer: customer._id,
          amount: charge.total,
          currency: "BDT",
          provider: "sslcommerz",
          tranId: nextTranId(),
          status: "pending",
          createdAt: hoursAfter(createdAt, 1),
        });
      }
    }

    if (collectedAt && !collectedBy) {
      throw new Error("A COD collection needs an operator or an admin account.");
    }

    if (collectedAt) {
      await CodCollection.create({
        parcel: parcel._id,
        branch: destination._id,
        operator: collectedBy._id,
        amountDue: cashDue,
        amountCollected: cashDue,
        at: collectedAt,
      });
    }
  }

  const [branchCount, userCount, parcelCount, paymentCount, codCount] =
    await Promise.all([
      Branch.countDocuments({ code: { $in: BRANCHES.map((branch) => branch.code) } }),
      User.countDocuments({ email: { $in: USERS.map((user) => user.email) } }),
      Parcel.countDocuments({ trackingId: { $in: DEMO_TRACKING_IDS } }),
      Payment.countDocuments({ tranId: DEMO_TRANSACTION_PATTERN }),
      CodCollection.countDocuments({
        parcel: {
          $in: await Parcel.find({
            trackingId: { $in: DEMO_TRACKING_IDS },
          })
            .select("_id")
            .lean()
            .then((rows) => rows.map((row) => row._id)),
        },
      }),
    ]);

  console.log("");
  console.log("Handoff demo data is ready.");
  console.log("");
  console.log(`Demo password for operator and customer accounts: ${DEMO_PASSWORD}`);
  console.log("");
  if (!adminPasswordHash) {
    console.log("SEED_ADMIN_PASSWORD is not set. The admin account was not created or reset.");
    console.log("");
  }
  console.log("Demo logins");
  console.log("-----------");
  if (adminPasswordHash) {
    console.log("Admin     admin@handoff.test       password from SEED_ADMIN_PASSWORD");
  } else {
    console.log("Admin     skipped");
  }
  console.log("Operator  operator@handoff.test       Dhaka Central (DHK-01)");
  console.log("Operator  operator.ctg@handoff.test   Chattogram Hub (CTG-01)");
  console.log("Customer  customer@handoff.test");
  console.log("");
  console.log("Demo parcels");
  console.log("------------");
  for (const spec of PARCELS) {
    console.log(
      `${spec.trackingId}  ${spec.status.padEnd(24)} ${spec.originCode} -> ${spec.destinationCode}  ${spec.paymentMethod} ${spec.paymentStatus}`,
    );
  }
  console.log("");
  console.log(
    `Seeded ${branchCount} branches, ${userCount} users, ${parcelCount} parcels, ${paymentCount} payments and ${codCount} COD collections.`,
  );
  console.log("");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await mongoose.disconnect();
    } catch {}
  });
