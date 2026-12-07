import clsx from "clsx";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

function pageHref(basePath, params, page, pageKey) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params || {})) {
    if (["page", "created", "updated", pageKey].includes(key)) {
      continue;
    }
    if (value == null || value === "" || value === "all") {
      continue;
    }
    search.set(key, String(value));
  }

  if (page > 1) {
    search.set(pageKey, String(page));
  }

  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

function pageNumbers(page, pages) {
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

const itemClass =
  "focus-ring inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors";

export default function Pagination({
  page,
  pages,
  total,
  basePath,
  params,
  pageKey = "page",
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="text-xs text-muted">
        {total} {total === 1 ? "result" : "results"}
        {pages > 1 ? ` · page ${page} of ${pages}` : ""}
      </p>

      {pages > 1 ? (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          {page > 1 ? (
            <Link
              href={pageHref(basePath, params, page - 1, pageKey)}
              className={clsx(
                itemClass,
                "border-line text-body hover:bg-page",
              )}
              aria-label="Previous page"
            >
              <ChevronLeft size={14} strokeWidth={2} />
            </Link>
          ) : (
            <span
              className={clsx(
                itemClass,
                "cursor-not-allowed border-line text-muted opacity-50",
              )}
              aria-hidden="true"
            >
              <ChevronLeft size={14} strokeWidth={2} />
            </span>
          )}

          {pageNumbers(page, pages).map((number) => (
            <Link
              key={number}
              href={pageHref(basePath, params, number, pageKey)}
              aria-current={number === page ? "page" : undefined}
              className={clsx(
                itemClass,
                number === page
                  ? "border-teal bg-teal-tint text-teal-deep"
                  : "border-line text-body hover:bg-page",
              )}
            >
              {number}
            </Link>
          ))}

          {page < pages ? (
            <Link
              href={pageHref(basePath, params, page + 1, pageKey)}
              className={clsx(
                itemClass,
                "border-line text-body hover:bg-page",
              )}
              aria-label="Next page"
            >
              <ChevronRight size={14} strokeWidth={2} />
            </Link>
          ) : (
            <span
              className={clsx(
                itemClass,
                "cursor-not-allowed border-line text-muted opacity-50",
              )}
              aria-hidden="true"
            >
              <ChevronRight size={14} strokeWidth={2} />
            </span>
          )}
        </nav>
      ) : null}
    </div>
  );
}
