import {
  CheckCircle2,
  CreditCard,
  MapPin,
  MapPinned,
  PackageCheck,
  ShieldCheck,
  Timer,
} from "lucide-react";
import FeeCalculator from "@/components/public/FeeCalculator";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { DIVISIONS, DISTRICTS_BY_DIVISION } from "@/config/locations";
import { listActiveBranches } from "@/services/branch-service";
import { formatCurrency } from "@/lib/format";
import { PRICING } from "@/config/pricing";

export const dynamic = "force-dynamic";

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

const coverage = DIVISIONS.map((division) => ({
  division,
  districts: DISTRICTS_BY_DIVISION[division],
}));

const districtCount = coverage.reduce(
  (total, item) => total + item.districts.length,
  0,
);

export default async function HomePage() {
  const branches = await listActiveBranches();
  const options = branches.map((branch) => ({
    id: String(branch._id),
    name: branch.name,
    code: branch.code,
    district: branch.district,
    division: branch.division,
  }));
  const featuredBranches = branches.slice(0, 6);

  return (
    <>
      <section className="relative overflow-hidden bg-charcoal">
        <div className="pointer-events-none absolute -right-40 top-1/2 h-[460px] w-[460px] -translate-y-1/2 rounded-full border border-white/5" />
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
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

            <form
              action="/track"
              method="get"
              className="mt-8 max-w-lg rounded-xl border border-white/10 bg-white/[0.04] p-4 sm:p-5"
            >
              <label
                htmlFor="hero-tracking"
                className="block text-[11px] font-medium uppercase tracking-[0.16em] text-white/50"
              >
                Track a parcel
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id="hero-tracking"
                  name="trackingId"
                  placeholder="BEC-4F8K2M9A"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={24}
                  required
                  className="focus-ring h-11 w-full rounded-xl border border-white/15 bg-white/10 px-3 font-mono text-sm uppercase tracking-wide text-white placeholder:text-white/30 transition-colors hover:border-white/25 focus:border-teal"
                />
                <Button type="submit" className="shrink-0">
                  Track parcel
                </Button>
              </div>
            </form>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button href="/signup" size="lg">
                Create an account
              </Button>
              <Button href="/branches" variant="secondaryDark" size="lg">
                Find a branch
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
              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-white/40">
                <span>Dhaka Central</span>
                <span>Chattogram Hub</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-card">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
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
        </div>
      </section>

      <section id="estimate" className="border-b border-line bg-page">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs font-medium text-teal-deep">
              <Timer size={13} strokeWidth={2} />
              No login needed
            </span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-body sm:text-4xl">
              Know the cost before you book.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">
              Pick the branches, enter the weight and see the delivery charge
              instantly. The estimate uses the same pricing as checkout.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-muted">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  size={16}
                  strokeWidth={2}
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                Dhaka to Dhaka starts at{" "}
                {formatCurrency(PRICING.dhakaToDhakaBase)}.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  size={16}
                  strokeWidth={2}
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                Everywhere else starts at{" "}
                {formatCurrency(PRICING.otherBase)} for the first{" "}
                {PRICING.baseWeightKg} kg.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  size={16}
                  strokeWidth={2}
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                Extra weight is {formatCurrency(PRICING.extraPerKg)} per kg.
              </li>
            </ul>

            <Button href="/signup" variant="secondary" className="mt-6">
              Book a parcel
            </Button>
          </div>

          <FeeCalculator branches={options} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-teal-deep">
            Coverage
          </span>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-body sm:text-4xl">
            8 divisions. All {districtCount} districts.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            From the capital to the coast, Handoff moves parcels through a
            branch network built for Bangladesh.
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {coverage.map((item) => (
            <Card key={item.division} className="p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-body">
                  {item.division}
                </p>
                <Badge tone="teal" capitalize={false}>
                  {item.districts.length}{" "}
                  {item.districts.length === 1 ? "district" : "districts"}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                {item.districts.slice(0, 4).join(", ")}
                {item.districts.length > 4 ? " and more" : ""}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-teal-deep">
                Drop-off branches
              </span>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-body sm:text-4xl">
                Active branches near you
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                Drop off a parcel or collect one in person at an active branch.
              </p>
            </div>
            <Button href="/branches" variant="secondary">
              View all branches
            </Button>
          </div>

          {featuredBranches.length === 0 ? (
            <p className="mt-8 rounded-xl border border-dashed border-line bg-page px-5 py-6 text-sm text-muted">
              Branches appear here as soon as an administrator activates them.
            </p>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featuredBranches.map((branch) => (
                <Card key={String(branch._id)} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-body">
                        {branch.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {branch.district}, {branch.division}
                      </p>
                    </div>
                    <Badge tone="neutral" capitalize={false}>
                      {branch.code}
                    </Badge>
                  </div>
                  <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted">
                    <MapPin size={13} strokeWidth={2} className="text-teal-deep" />
                    Drop-off and collection point
                  </p>
                </Card>
              ))}
            </div>
          )}

          <p className="mt-4 text-xs leading-relaxed text-muted">
            Only active branches are listed.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="overflow-hidden rounded-2xl bg-charcoal px-6 py-10 sm:px-10 sm:py-12">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Ready to send your first parcel?
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/60">
                Create an account to book a pickup, pay securely and follow
                every movement.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button href="/signup" size="lg">
                Create an account
              </Button>
              <Button href="/login" variant="secondaryDark" size="lg">
                Sign in
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
