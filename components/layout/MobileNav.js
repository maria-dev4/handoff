"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/components/layout/nav";

export default function MobileNav({ role }) {
  const pathname = usePathname();
  const items = NAV[role] || [];

  return (
    <nav className="flex gap-1 overflow-x-auto border-t border-line px-3 lg:hidden">
      {items.map((item, index) => {
        const active =
          index === 0
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm transition-colors",
              active
                ? "border-teal text-teal-deep"
                : "border-transparent text-muted hover:text-body",
            )}
          >
            <Icon size={16} strokeWidth={1.75} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
