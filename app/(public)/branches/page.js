import { MapPinned, ShieldCheck } from "lucide-react";
import BranchExplorer from "@/components/public/BranchExplorer";
import { branchPoint } from "@/config/geo";
import { listActiveBranches } from "@/services/branch-service";

export const dynamic = "force-dynamic";

export const metadata = { title: "Branch locations" };

export default async function BranchesPage() {
  const branches = await listActiveBranches();

  const points = branches
    .map((branch) => {
      const point = branchPoint(branch);

      if (!point) {
        return null;
      }

      return {
        id: String(branch._id),
        name: branch.name,
        code: branch.code,
        district: branch.district,
        division: branch.division,
        lat: point.lat,
        lng: point.lng,
        approximate: point.approximate,
      };
    })
    .filter(Boolean);

  return (
    <div className="bg-page">
      <section className="border-b border-line bg-charcoal">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
            <MapPinned size={13} className="text-teal" />
            {points.length} active {points.length === 1 ? "branch" : "branches"}
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Drop-off branches across Bangladesh
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/60 sm:text-base">
            Search by name, code, area or district, then choose the branch that
            is closest to you.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <BranchExplorer branches={points} />

        <p className="mt-6 inline-flex items-start gap-2 text-xs leading-relaxed text-muted">
          <ShieldCheck
            size={14}
            strokeWidth={2}
            className="mt-0.5 shrink-0 text-teal-deep"
          />
          Only active drop-off branches appear here. Exact branch contact
          details are shared once your booking is confirmed.
        </p>
      </section>
    </div>
  );
}
