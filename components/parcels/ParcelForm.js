"use client";

import { useActionState, useMemo, useState } from "react";
import clsx from "clsx";
import {
  ArrowRight,
  Banknote,
  MapPin,
  Package,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { createParcelAction } from "@/actions/parcels";
import ChargeSummary from "@/components/parcels/ChargeSummary";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import { PRICING, calculateCharge, estimateDeliveryDate } from "@/config/pricing";
import { formatDate } from "@/lib/format";
import { useActionToast } from "@/lib/use-action-toast";

const paymentOptions = [
  {
    value: "prepaid",
    label: "Prepaid",
    description: "Pay the delivery charge online after booking.",
    icon: Wallet,
  },
  {
    value: "cod",
    label: "Cash on delivery",
    description: "The receiver pays the charge and product amount in cash.",
    icon: Banknote,
  },
];

export default function ParcelForm({ branches }) {
  const [state, formAction, pending] = useActionState(
    createParcelAction,
    {},
  );
  const [originId, setOriginId] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [weight, setWeight] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("prepaid");
  const [productAmount, setProductAmount] = useState("0");
  const errors = state?.fieldErrors || {};

  useActionToast(state);

  const estimate = useMemo(() => {
    const origin = branches.find((branch) => branch.id === originId);
    const destination = branches.find(
      (branch) => branch.id === destinationId,
    );
    const weightKg = Number(weight);

    if (!origin || !destination || weight.trim() === "") {
      return null;
    }
    if (!Number.isFinite(weightKg)) {
      return null;
    }

    try {
      return {
        charge: calculateCharge({
          originDistrict: origin.district,
          destinationDistrict: destination.district,
          weightKg,
        }),
        eta: estimateDeliveryDate({
          originDistrict: origin.district,
          destinationDistrict: destination.district,
          bookedAt: new Date(),
        }),
      };
    } catch {
      return null;
    }
  }, [branches, destinationId, originId, weight]);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form action={formAction} className="space-y-4 lg:col-span-2">
        {state?.message && !state?.ok ? (
          <Alert tone="error">{state.message}</Alert>
        ) : null}

        <Card className="p-6">
          <h2 className="text-base font-semibold text-body">Route</h2>
          <p className="mt-1 text-sm text-muted">
            Only active branches can be selected for a new booking.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field
              label="Pickup branch"
              htmlFor="originBranch"
              error={errors.originBranch}
            >
              <Select
                id="originBranch"
                name="originBranch"
                value={originId}
                onChange={(event) => setOriginId(event.target.value)}
                required
                aria-invalid={Boolean(errors.originBranch)}
              >
                <option value="">Select a pickup branch</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} · {branch.district}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Delivery branch"
              htmlFor="destinationBranch"
              error={errors.destinationBranch}
            >
              <Select
                id="destinationBranch"
                name="destinationBranch"
                value={destinationId}
                onChange={(event) => setDestinationId(event.target.value)}
                required
                aria-invalid={Boolean(errors.destinationBranch)}
              >
                <option value="">Select a delivery branch</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} · {branch.district}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="mt-4 max-w-xs">
            <Field
              label="Weight (kg)"
              htmlFor="weightKg"
              error={errors.weightKg}
              hint={`${PRICING.minWeightKg}–${PRICING.maxWeightKg} kg. We bill per started kilogram.`}
            >
              <Input
                id="weightKg"
                name="weightKg"
                type="number"
                inputMode="decimal"
                min={PRICING.minWeightKg}
                max={PRICING.maxWeightKg}
                step="0.1"
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
                placeholder="0.5"
                required
                aria-invalid={Boolean(errors.weightKg)}
              />
            </Field>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-body">Receiver</h2>
          <p className="mt-1 text-sm text-muted">
            Tell us who will collect the parcel at the destination branch.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field
              label="Full name"
              htmlFor="receiverName"
              error={errors.receiverName}
            >
              <Input
                id="receiverName"
                name="receiverName"
                autoComplete="name"
                placeholder="Rahim Uddin"
                required
                aria-invalid={Boolean(errors.receiverName)}
              />
            </Field>

            <Field
              label="Mobile number"
              htmlFor="receiverPhone"
              error={errors.receiverPhone}
            >
              <Input
                id="receiverPhone"
                name="receiverPhone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="01712345678"
                required
                aria-invalid={Boolean(errors.receiverPhone)}
              />
            </Field>
          </div>

          <div className="mt-4">
            <Field
              label="Delivery address"
              htmlFor="receiverAddress"
              error={errors.receiverAddress}
            >
              <Textarea
                id="receiverAddress"
                name="receiverAddress"
                placeholder="House, road, area and any delivery notes"
                maxLength={200}
                required
                aria-invalid={Boolean(errors.receiverAddress)}
              />
            </Field>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-body">Payment</h2>
          <p className="mt-1 text-sm text-muted">
            Choose how the delivery charge will be settled.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {paymentOptions.map((option) => {
              const Icon = option.icon;
              const selected = paymentMethod === option.value;

              return (
                <label
                  key={option.value}
                  className={clsx(
                    "flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors",
                    selected
                      ? "border-teal bg-teal-tint/50"
                      : "border-line bg-card hover:border-[#CBD2DA]",
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.value}
                    checked={selected}
                    onChange={() => setPaymentMethod(option.value)}
                    className="sr-only"
                  />
                  <span
                    className={clsx(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                      selected
                        ? "bg-teal text-ink"
                        : "bg-page text-muted",
                    )}
                  >
                    <Icon size={17} strokeWidth={1.75} />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-body">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          {paymentMethod === "cod" ? (
            <div className="mt-4 max-w-xs">
              <Field
                label="Product amount (BDT)"
                htmlFor="productAmount"
                error={errors.productAmount}
                hint="Optional cash the receiver pays for the product."
              >
                <Input
                  id="productAmount"
                  name="productAmount"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={productAmount}
                  onChange={(event) => setProductAmount(event.target.value)}
                  aria-invalid={Boolean(errors.productAmount)}
                />
              </Field>
            </div>
          ) : null}
        </Card>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={pending}>
            {pending ? "Booking…" : "Book parcel"}
            <Package size={16} strokeWidth={2} />
          </Button>
          <Button href="/dashboard/parcels" variant="ghost">
            Cancel
          </Button>
        </div>
      </form>

      <div className="space-y-4">
        <Card className="p-6 lg:sticky lg:top-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-tint text-teal-deep">
              <MapPin size={17} strokeWidth={1.75} />
            </span>
            <h2 className="text-base font-semibold text-body">
              Charge estimate
            </h2>
          </div>

          <div className="mt-5" aria-live="polite">
            {estimate ? (
              <>
                <ChargeSummary
                  charge={estimate.charge}
                  paymentMethod={paymentMethod}
                  productAmount={productAmount}
                />
                <div className="mt-4 flex items-start gap-2 border-t border-line pt-4 text-sm">
                  <ArrowRight
                    size={16}
                    strokeWidth={1.75}
                    className="mt-0.5 shrink-0 text-teal-deep"
                  />
                  <p className="text-muted">
                    Estimated delivery{" "}
                    <span className="font-medium text-body">
                      {formatDate(estimate.eta)}
                    </span>
                  </p>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-dashed border-line bg-page/60 p-4 text-sm leading-relaxed text-muted">
                Choose pickup and delivery branches, then enter a weight to see
                the delivery charge and estimated delivery date.
              </div>
            )}
          </div>

          <div className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <ShieldCheck
              size={15}
              strokeWidth={1.75}
              className="mt-0.5 shrink-0 text-teal-deep"
            />
            The final charge is recalculated on the server when you book.
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-body">Booking rules</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
            <li>Both branches must be active at the time of booking.</li>
            <li>
              You can cancel online only before the pickup branch receives the
              parcel.
            </li>
            <li>
              The delivery charge covers up to {PRICING.baseWeightKg} kg, then{" "}
              {PRICING.extraPerKg} BDT per started kilogram.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
