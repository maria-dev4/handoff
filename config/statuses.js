export const PARCEL_STATUSES = [
  "booked",
  "received_at_origin",
  "in_transit",
  "received_at_destination",
  "out_for_delivery",
  "delivered",
  "failed",
  "cancelled",
];

export const TERMINAL_STATUSES = ["delivered", "cancelled"];

export const FAILURE_REASONS = [
  "recipient_unavailable",
  "wrong_address",
  "recipient_refused",
  "phone_unreachable",
  "other",
];

export const FAILURE_REASON_LABELS = {
  recipient_unavailable: "Recipient unavailable",
  wrong_address: "Wrong address",
  recipient_refused: "Recipient refused",
  phone_unreachable: "Phone unreachable",
  other: "Other",
};

export const PARCEL_STATUS_META = {
  booked: { label: "Booked", tone: "info" },
  received_at_origin: { label: "Received at origin", tone: "warning" },
  in_transit: { label: "In transit", tone: "info" },
  received_at_destination: {
    label: "Received at destination",
    tone: "warning",
  },
  out_for_delivery: { label: "Out for delivery", tone: "info" },
  delivered: { label: "Delivered", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const PAYMENT_METHOD_META = {
  prepaid: { label: "Prepaid" },
  cod: { label: "Cash on delivery" },
};

export const PAYMENT_STATUS_META = {
  unpaid: { label: "Unpaid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  na: { label: "Pay on delivery", tone: "neutral" },
};

export const PAYMENT_OUTCOME_META = {
  pending: { label: "Pending", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export function parcelStatusMeta(status) {
  return PARCEL_STATUS_META[status] || { label: status, tone: "neutral" };
}

export function paymentMethodLabel(method) {
  return PAYMENT_METHOD_META[method]?.label || method;
}

export function paymentStatusMeta(status) {
  return PAYMENT_STATUS_META[status] || { label: status, tone: "neutral" };
}

export function paymentOutcomeMeta(status) {
  return PAYMENT_OUTCOME_META[status] || { label: status, tone: "neutral" };
}
