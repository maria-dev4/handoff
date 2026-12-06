export function formatDate(value) {
  if (!value) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatDateTime(value) {
  if (!value) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

export function formatCurrency(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return "—";
  }
  return `৳${numberFormatter.format(amount)}`;
}

export function formatWeight(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return "—";
  }
  return `${numberFormatter.format(amount)} kg`;
}
