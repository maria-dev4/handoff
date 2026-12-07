"use client";

import { useMemo, useState } from "react";
import { Clock3, Route } from "lucide-react";
import Card from "@/components/ui/Card";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { PRICING } from "@/config/pricing";
import { feeQuote } from "@/lib/fee-quote";
import { formatCurrency, formatDate } from "@/lib/format";

export default function FeeCalculator({ branches = [] }) {
  const [originId, setOriginId] = useState(branches[0]?.id || "");
  const [destinationId, setDestinationId] = useState(
    branches[1]?.id || branches[0]?.id || "",
  );
  const [weight, setWeight] = useState("1");

  const origin = branches.find((branch) => branch.id === originId) || null;
  const destination =
    branches.find((branch) => branch.id === destinationId) || null;

  const quote = useMemo(
    () =>
      feeQuote({
        originDistrict: origin?.district,
        destinationDistrict: destination?.district,
        weightKg: weight,
      }),
    [origin?.district, destination?.district, weight],
  );

  if (branches.length === 0) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-body">
          The fee calculator is almost ready.
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          It opens as soon as an administrator activates a branch.
        </p>
      </Card>
    );
  }

  const weightInvalid = weight.trim() !== "" && quote === null;

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-tint text-teal-deep">
          <Route size={18} strokeWidth={1.75} />
        </span>
        <div>
          <h3 className="text-base font-semibold text-body">
            Instant fee estimate
          </h3>
          <p className="text-xs text-muted">No account needed.</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pickup branch" htmlFor="fee-origin">
            <Select
              id="fee-origin"
              value={originId}
              onChange={(event) => setOriginId(event.target.value)}
            >
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name} · {branch.district}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Delivery branch" htmlFor="fee-destination">
            <Select
              id="fee-destination"
              value={destinationId}
              onChange={(event) => setDestinationId(event.target.value)}
            >
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name} · {branch.district}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label="Parcel weight"
          htmlFor="fee-weight"
          error={
            weightInvalid
              ? `Enter a weight between ${PRICING.minWeightKg} and ${PRICING.maxWeightKg} kg.`
              : undefined
          }
          hint={`${PRICING.baseWeightKg} kg included, then ${formatCurrency(PRICING.extraPerKg)} per extra kg.`}
        >
          <Input
            id="fee-weight"
            type="number"
            inputMode="decimal"
            min={PRICING.minWeightKg}
            max={PRICING.maxWeightKg}
            step="0.1"
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
          />
        </Field>
      </div>

      {quote ? (
        <div className="mt-5 rounded-xl border border-teal/30 bg-teal-tint/60 p-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-teal-deep">
            Estimated delivery charge
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-teal-deep">
            {formatCurrency(quote.total)}
          </p>
          <p className="mt-1 text-xs text-teal-deep/80">
            {quote.billableKg} kg billable · base {formatCurrency(quote.base)}
            {quote.extraCharge > 0
              ? ` + ${formatCurrency(quote.extraCharge)} extra weight`
              : ""}
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-teal-deep">
            <Clock3 size={13} strokeWidth={2} />
            Estimated delivery {formatDate(quote.estimatedDeliveryDate)}
          </p>
        </div>
      ) : (
        <p className="mt-5 rounded-xl border border-line bg-page px-4 py-3 text-sm text-muted">
          Choose both branches and enter a valid weight to see the charge.
        </p>
      )}

      <p className="mt-4 text-xs leading-relaxed text-muted">
        This is an estimate. The final charge is confirmed when you book.
      </p>
    </Card>
  );
}
