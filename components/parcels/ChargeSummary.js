import { PRICING } from "@/config/pricing";
import { formatCurrency, formatWeight } from "@/lib/format";

function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-body">{value}</dd>
    </div>
  );
}

export default function ChargeSummary({
  charge,
  productAmount = 0,
  paymentMethod = "prepaid",
}) {
  if (!charge) {
    return null;
  }

  const product = Number(productAmount) || 0;
  const codDue = charge.total + (paymentMethod === "cod" ? product : 0);

  return (
    <div>
      <dl className="space-y-2.5 text-sm">
        <Row
          label={`Base charge (up to ${formatWeight(PRICING.baseWeightKg)})`}
          value={formatCurrency(charge.base)}
        />
        <Row
          label="Billable weight"
          value={formatWeight(charge.billableKg)}
        />
        {charge.extraKg > 0 ? (
          <Row
            label={`Extra weight (${charge.extraKg} kg × ${formatCurrency(
              PRICING.extraPerKg,
            )})`}
            value={formatCurrency(charge.extraCharge)}
          />
        ) : null}
      </dl>

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-4">
        <span className="text-sm font-medium text-body">Delivery charge</span>
        <span className="text-2xl font-semibold tracking-tight text-body">
          {formatCurrency(charge.total)}
        </span>
      </div>

      {paymentMethod === "cod" ? (
        <div className="mt-4 space-y-2 rounded-lg bg-page p-3 text-sm">
          <Row label="Product amount" value={formatCurrency(product)} />
          <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2">
            <dt className="font-medium text-body">Cash due on delivery</dt>
            <dd className="font-semibold text-body">
              {formatCurrency(codDue)}
            </dd>
          </div>
        </div>
      ) : null}
    </div>
  );
}
