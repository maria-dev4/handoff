"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Clock3,
  MapPin,
  PackageSearch,
  Search,
  ShieldCheck,
} from "lucide-react";
import { trackParcelAction } from "@/actions/tracking";
import StatusBadge from "@/components/parcels/StatusBadge";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import { parcelStatusMeta } from "@/config/statuses";
import { formatDate, formatDateTime } from "@/lib/format";
import { useActionToast } from "@/lib/use-action-toast";

function Area({ label, branch, align = "left" }) {
  return (
    <div className={align === "right" ? "sm:text-right" : undefined}>
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
        {label}
      </p>
      <p className="mt-1 text-sm font-medium text-body">
        {branch ? branch.name : "—"}
      </p>
      <p className="text-xs text-muted">
        {branch ? `${branch.district}, ${branch.division}` : "Not available"}
      </p>
    </div>
  );
}

function Timeline({ events }) {
  const ordered = [...events].reverse();

  return (
    <ol className="mt-3">
      {ordered.map((event, index) => {
        const latest = index === 0;
        const last = index === ordered.length - 1;

        return (
          <li key={`${event.status}-${event.at}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={
                  latest
                    ? "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-teal ring-4 ring-teal-tint"
                    : "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-line"
                }
              />
              {last ? null : <span className="mt-1 w-px flex-1 bg-line" />}
            </div>
            <div className={last ? "-mt-0.5 pb-1" : "-mt-0.5 pb-5"}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-body">
                  {parcelStatusMeta(event.status).label}
                </p>
                {latest ? <Badge tone="teal">Latest</Badge> : null}
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {formatDateTime(event.at)}
                {event.branch
                  ? ` · ${event.branch.name}, ${event.branch.district}`
                  : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function TrackPanel({ initialTrackingId = "" }) {
  const [state, formAction, pending] = useActionState(trackParcelAction, {});
  const errors = state?.fieldErrors || {};
  const autoRun = useRef(initialTrackingId);
  const parcel = state?.ok ? state.parcel : null;

  useActionToast(state);

  useEffect(() => {
    const value = autoRun.current;

    if (!value) {
      return;
    }

    autoRun.current = "";

    const data = new FormData();
    data.set("trackingId", value);
    formAction(data);
  }, [formAction]);

  return (
    <Card className="p-5 sm:p-6">
      <form action={formAction} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field
              label="Tracking ID"
              htmlFor="trackingId"
              error={errors.trackingId}
              hint="It looks like BEC-4F8K2M9A and is on your booking confirmation."
            >
              <Input
                id="trackingId"
                name="trackingId"
                defaultValue={initialTrackingId}
                placeholder="BEC-4F8K2M9A"
                autoComplete="off"
                spellCheck={false}
                className="font-mono uppercase tracking-wide"
                required
              />
            </Field>
          </div>
          <Button type="submit" loading={pending} className="sm:mb-[26px]">
            {pending ? null : <Search size={16} strokeWidth={2} />}
            Track parcel
          </Button>
        </div>
      </form>

      {state?.message && !state?.ok ? (
        <Alert tone="error" className="mt-4">
          {state.message}
        </Alert>
      ) : null}

      {parcel ? (
        <article className="mt-6 border-t border-line pt-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                Tracking ID
              </p>
              <p className="mt-1 font-mono text-xl tracking-wide text-body">
                {parcel.trackingId}
              </p>
            </div>
            <StatusBadge status={parcel.status} />
          </div>

          <dl className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-page/60 p-3">
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                Booked
              </dt>
              <dd className="mt-1 text-sm font-medium text-body">
                {formatDate(parcel.bookedAt)}
              </dd>
            </div>
            <div className="rounded-xl border border-line bg-page/60 p-3">
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                Estimated delivery
              </dt>
              <dd className="mt-1 text-sm font-medium text-body">
                {formatDate(parcel.estimatedDeliveryDate)}
              </dd>
            </div>
            <div className="rounded-xl border border-line bg-page/60 p-3">
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                Current branch
              </dt>
              <dd className="mt-1 text-sm font-medium text-body">
                {parcel.currentBranch
                  ? parcel.currentBranch.name
                  : "Moving through the network"}
              </dd>
              {parcel.currentBranch ? (
                <dd className="text-xs text-muted">
                  {parcel.currentBranch.district},{" "}
                  {parcel.currentBranch.division}
                </dd>
              ) : null}
            </div>
          </dl>

          <div className="mt-5 flex flex-col gap-4 rounded-xl border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <Area label="From" branch={parcel.origin} />
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-tint text-teal-deep sm:flex">
              <ArrowRight size={16} strokeWidth={2} />
            </span>
            <Area label="To" branch={parcel.destination} align="right" />
          </div>

          <div className="mt-6 flex items-center gap-2">
            <MapPin size={15} className="text-teal-deep" />
            <h3 className="text-sm font-semibold text-body">
              Movement history
            </h3>
          </div>

          {parcel.events.length === 0 ? (
            <p className="mt-3 rounded-xl border border-line bg-page px-4 py-3 text-sm text-muted">
              No movements have been recorded yet. Check back soon.
            </p>
          ) : (
            <Timeline events={parcel.events} />
          )}

          <p className="mt-5 inline-flex items-start gap-2 text-xs leading-relaxed text-muted">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-teal-deep" />
            Public tracking only shows delivery progress and branch areas. It
            never shows names, phone numbers, addresses, payment details or
            staff information.
          </p>
        </article>
      ) : null}

      {!parcel && !state?.message ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-dashed border-line bg-page/50 px-6 py-10 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-tint text-teal-deep">
            <PackageSearch size={20} strokeWidth={1.75} />
          </span>
          <div>
            <p className="text-sm font-medium text-body">
              Ready when you are
            </p>
            <p className="mt-1 text-sm text-muted">
              Enter a tracking ID to see where your parcel is now.
            </p>
          </div>
          <p className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Clock3 size={13} strokeWidth={2} /> Updates appear as branches scan
            the parcel.
          </p>
        </div>
      ) : null}
    </Card>
  );
}
