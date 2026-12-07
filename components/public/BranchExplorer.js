"use client";

import { useCallback, useMemo, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import BranchMap from "@/components/map/BranchMap";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Input";
import clsx from "clsx";

export default function BranchExplorer({ branches }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) {
      return branches;
    }

    return branches.filter((branch) =>
      [branch.name, branch.code, branch.district, branch.division].some(
        (value) => value.toLowerCase().includes(term),
      ),
    );
  }, [branches, query]);

  const activeId = filtered.some((branch) => branch.id === selectedId)
    ? selectedId
    : null;

  const handleSelect = useCallback((id) => {
    setSelectedId(id);
  }, []);

  if (branches.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={MapPin}
          title="No active branches yet"
          description="Drop-off branches appear here as soon as an administrator activates them."
        />
      </Card>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
      <Card className="order-2 overflow-hidden lg:order-1">
        <div className="border-b border-line p-4">
          <div className="relative">
            <Search
              size={15}
              strokeWidth={2}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, code, district or division"
              aria-label="Search active branches"
              className={clsx(inputClass, "pl-9", query ? "pr-9" : undefined)}
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear branch search"
                className="focus-ring absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:bg-page hover:text-body"
              >
                <X size={14} strokeWidth={2} />
              </button>
            ) : null}
          </div>
          <p className="mt-2 text-xs text-muted" aria-live="polite">
            Showing {filtered.length} of {branches.length} active{" "}
            {branches.length === 1 ? "branch" : "branches"}
          </p>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No branches match that search"
            description="Try a branch name, code, district or division."
            action={
              <button
                type="button"
                onClick={() => setQuery("")}
                className="focus-ring rounded-lg text-sm font-medium text-teal-deep underline-offset-4 hover:underline"
              >
                Clear search
              </button>
            }
          />
        ) : (
          <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
            {filtered.map((branch) => {
              const active = branch.id === activeId;

              return (
                <li key={branch.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(branch.id)}
                    aria-pressed={active}
                    className={clsx(
                      "focus-ring flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors",
                      active ? "bg-teal-tint/45" : "hover:bg-page",
                    )}
                  >
                    <span
                      className={clsx(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        active
                          ? "bg-teal text-ink"
                          : "bg-teal-tint text-teal-deep",
                      )}
                    >
                      <MapPin size={16} strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-body">
                          {branch.name}
                        </span>
                        <Badge tone="neutral" capitalize={false}>
                          {branch.code}
                        </Badge>
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {branch.district}, {branch.division}
                      </span>
                      {branch.approximate ? (
                        <span className="mt-0.5 block text-[11px] text-muted">
                          Pin shows the district area
                        </span>
                      ) : null}
                    </span>
                    {active ? (
                      <span className="mt-1 shrink-0 text-[11px] font-medium uppercase tracking-[0.12em] text-teal-deep">
                        On map
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="order-1 overflow-hidden p-2 lg:order-2">
        <BranchMap
          branches={filtered}
          selectedId={activeId}
          onSelect={handleSelect}
          className="h-[320px] w-full rounded-xl sm:h-[440px]"
        />
      </Card>
    </div>
  );
}
