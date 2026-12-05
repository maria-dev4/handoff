import {
  CreditCard,
  MapPinned,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

const features = [
  {
    icon: PackageCheck,
    title: "Door-to-door booking",
    description:
      "Book a parcel in minutes and choose the branches that work for you.",
  },
  {
    icon: MapPinned,
    title: "Nationwide coverage",
    description:
      "A network across 8 divisions and all 64 districts of Bangladesh.",
  },
  {
    icon: CreditCard,
    title: "Prepaid or cash on delivery",
    description:
      "Pay online at booking or let the receiver pay when the parcel arrives.",
  },
];

const journey = [
  { label: "Booked", detail: "Pickup details confirmed" },
  { label: "In transit", detail: "Moving between branches" },
  { label: "Out for delivery", detail: "On the way to the receiver" },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-charcoal">
        <div className="pointer-events-none absolute -right-40 top-1/2 h-[460px] w-[460px] -translate-y-1/2 rounded-full border border-white/5" />
        <div className="mx-auto grid max-w-6xl gap-14 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
              <span className="h-1.5 w-1.5 rounded-full bg-teal" />
              Bangla Express Courier Ltd.
            </span>
            <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Parcels delivered,{" "}
              <span className="text-teal">simply.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-white/60">
              Book a pickup, follow every movement and pay securely — across
              all 64 districts of Bangladesh.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/signup" size="lg">
                Create an account
              </Button>
              <Button
                href="/login"
                variant="outline"
                size="lg"
                className="border-white/15 bg-transparent text-white hover:bg-white/5"
              >
                Sign in
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/45">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={14} className="text-teal" />
                Secure online payments
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPinned size={14} className="text-teal" />
                8 divisions, 64 districts
              </span>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-lift">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/40">
                  Tracking preview
                </span>
                <span className="rounded-md bg-status-out px-2 py-1 text-[11px] font-medium text-status-out-ink">
                  In transit
                </span>
              </div>
              <p className="mt-5 font-mono text-lg tracking-wide text-white">
                BEC-4F8K2M9A
              </p>
              <div className="mt-6 space-y-4">
                {journey.map((step, index) => (
                  <div key={step.label} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span
                        className={
                          index === journey.length - 1
                            ? "h-2.5 w-2.5 rounded-full border-2 border-teal bg-charcoal"
                            : "h-2.5 w-2.5 rounded-full bg-teal"
                        }
                      />
                      {index < journey.length - 1 ? (
                        <span className="mt-1 h-7 w-px bg-white/10" />
                      ) : null}
                    </div>
                    <div className="-mt-1">
                      <p className="text-sm font-medium text-white">
                        {step.label}
                      </p>
                      <p className="text-xs text-white/40">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-4 sm:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title} className="p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-tint text-teal-deep">
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <h2 className="mt-4 text-base font-semibold text-body">
                  {feature.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {feature.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>
    </>
  );
}
