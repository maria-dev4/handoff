import { MapPinned, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import TrackPanel from "@/components/public/TrackPanel";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export const metadata = { title: "Track a parcel" };

export default async function TrackPage({ searchParams }) {
  const params = await searchParams;
  const raw =
    typeof params?.trackingId === "string" ? params.trackingId : "";
  const trackingId = raw.trim().slice(0, 24);

  return (
    <div className="bg-page">
      <section className="border-b border-line bg-charcoal">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
            <Sparkles size={13} className="text-teal" />
            Live parcel updates
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Where is my parcel?
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/60 sm:text-base">
            Enter your tracking ID to see the current status, branch area and
            every recorded movement.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        <TrackPanel initialTrackingId={trackingId} />

        <aside className="space-y-4">
          <Card className="p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-tint text-teal-deep">
              <ShieldCheck size={18} strokeWidth={1.75} />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-body">
              Private by design
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Public tracking never shows names, phone numbers, street
              addresses, payment details or staff information.
            </p>
          </Card>

          <Card className="p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-tint text-teal-deep">
              <MapPinned size={18} strokeWidth={1.75} />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-body">
              Collecting in person?
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Find the active drop-off branch closest to you before you set out.
            </p>
            <Button
              href="/branches"
              variant="secondary"
              size="sm"
              className="mt-3"
            >
              Browse branches
            </Button>
          </Card>

          <p className="px-1 text-xs leading-relaxed text-muted">
            Looking for a delivery estimate?{" "}
            <Link
              href="/#estimate"
              className="font-medium text-teal-deep underline-offset-4 hover:underline"
            >
              Use the fee calculator
            </Link>{" "}
            on the home page.
          </p>
        </aside>
      </section>
    </div>
  );
}
