"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import Logo from "@/components/layout/Logo";
import { NAV } from "@/components/layout/nav";

export default function Sidebar({ role }) {
  const pathname = usePathname();
  const items = NAV[role] || [];

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-charcoal lg:flex">
      <div className="flex h-16 items-center px-5">
        <Logo inverted />
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {items.map((item, index) => {
          const active =
            index === 0
              ? pathname === item.href
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                active
                  ? "bg-white/[0.06] text-white"
                  : "text-white/60 hover:bg-white/[0.04] hover:text-white",
              )}
            >
              <span
                className={clsx(
                  "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-teal transition-opacity",
                  active ? "opacity-100" : "opacity-0",
                )}
              />
              <Icon
                size={18}
                strokeWidth={1.75}
                className={
                  active
                    ? "text-teal"
                    : "text-white/45 transition-colors group-hover:text-white/75"
                }
              />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link
          href="/"
          className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-white/45 transition-colors hover:bg-white/[0.04] hover:text-white/80"
        >
          View public site
          <ArrowUpRight size={14} strokeWidth={1.75} />
        </Link>
      </div>
    </aside>
  );
}
