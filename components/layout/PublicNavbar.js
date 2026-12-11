"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Logo from "@/components/layout/Logo";
import { logoutAction } from "@/actions/auth";

const LINKS = [
  { href: "/track", label: "Track" },
  { href: "/branches", label: "Branches" },
];

const menuItemClass =
  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-white/75 transition-colors hover:bg-white/10 hover:text-white";

const mobileLinkClass =
  "flex items-center rounded-lg px-3 py-2.5 text-sm text-white/75 transition-colors hover:bg-white/5 hover:text-white";

function isActive(pathname, href) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function PublicNavbar({ nav }) {
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    setProfileOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!profileOpen) {
      return undefined;
    }

    function onPointerDown(event) {
      if (!profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    function onKeyDown(event) {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-charcoal/95 shadow-[0_10px_30px_rgba(10,12,16,0.35)] backdrop-blur">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center justify-self-start">
          <Logo inverted />
        </div>

        <nav
          aria-label="Public"
          className="hidden items-center gap-0.5 rounded-full border border-white/10 bg-white/5 p-1 md:flex"
        >
          {LINKS.map((link) => {
            const active = isActive(pathname, link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "focus-ring rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "text-white/65 hover:bg-white/5 hover:text-white",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center justify-self-end gap-2 sm:gap-3">
          {nav.signedIn ? (
            <>
              <Button
                href={nav.dashboardHref}
                size="sm"
                className="hidden sm:inline-flex"
              >
                Dashboard
              </Button>

              <span
                aria-hidden="true"
                className="hidden h-6 w-px bg-white/10 sm:block"
              />

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-label="Open profile menu"
                  onClick={() => {
                    setProfileOpen((open) => !open);
                    setMobileOpen(false);
                  }}
                  className={clsx(
                    "focus-ring flex items-center gap-2 rounded-full border py-1 pl-1 pr-2 transition-colors",
                    profileOpen
                      ? "border-white/20 bg-white/10"
                      : "border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10",
                  )}
                >
                  <Avatar name={nav.name} src={nav.picture} size={32} />
                  <span className="hidden max-w-[7rem] truncate text-sm font-medium text-white/85 md:inline">
                    {nav.name}
                  </span>
                  <ChevronDown
                    size={15}
                    strokeWidth={2}
                    aria-hidden="true"
                    className={clsx(
                      "text-white/50 transition-transform duration-200",
                      profileOpen && "rotate-180",
                    )}
                  />
                </button>

                {profileOpen ? (
                  <div
                    role="menu"
                    aria-label="Profile"
                    className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-white/10 bg-charcoal-soft/95 p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.45)] backdrop-blur"
                  >
                    <div className="border-b border-white/10 px-3 py-2.5">
                      <p className="truncate text-sm font-medium text-white">
                        {nav.name}
                      </p>
                      {nav.email ? (
                        <p className="truncate text-xs text-white/50">
                          {nav.email}
                        </p>
                      ) : null}
                    </div>

                    <div className="pt-1">
                      <Link
                        href={nav.profileHref}
                        role="menuitem"
                        className={menuItemClass}
                      >
                        <UserRound size={16} strokeWidth={1.75} />
                        My Profile
                      </Link>
                      <Link
                        href={nav.settingsHref}
                        role="menuitem"
                        className={menuItemClass}
                      >
                        <Settings size={16} strokeWidth={1.75} />
                        Account Settings
                      </Link>
                      <form action={logoutAction}>
                        <button
                          type="submit"
                          role="menuitem"
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200"
                        >
                          <LogOut size={16} strokeWidth={1.75} />
                          Logout
                        </button>
                      </form>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="focus-ring hidden rounded-lg px-2.5 py-2 text-sm text-white/70 transition-colors hover:text-white sm:inline-flex"
              >
                Sign in
              </Link>
              <Button
                href="/signup"
                size="sm"
                className="hidden sm:inline-flex"
              >
                Create account
              </Button>
            </>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => {
              setMobileOpen((open) => !open);
              setProfileOpen(false);
            }}
            className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-white/80 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white md:hidden"
          >
            {mobileOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-white/10 bg-charcoal md:hidden">
          <div className="mx-auto max-w-6xl space-y-1 px-4 py-3 sm:px-6">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={
                  isActive(pathname, link.href) ? "page" : undefined
                }
                className={clsx(
                  mobileLinkClass,
                  isActive(pathname, link.href) && "bg-white/10 text-white",
                )}
              >
                {link.label}
              </Link>
            ))}

            <div className="my-2 h-px bg-white/10" />

            {nav.signedIn ? (
              <>
                <div className="flex items-center gap-3 px-3 py-2">
                  <Avatar name={nav.name} src={nav.picture} size={38} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {nav.name}
                    </p>
                    {nav.email ? (
                      <p className="truncate text-xs text-white/50">
                        {nav.email}
                      </p>
                    ) : null}
                  </div>
                </div>
                <Button
                  href={nav.dashboardHref}
                  className="mt-1 w-full"
                  size="md"
                >
                  Dashboard
                </Button>
                <Link href={nav.profileHref} className={mobileLinkClass}>
                  <UserRound
                    size={16}
                    strokeWidth={1.75}
                    className="mr-2.5"
                  />
                  My Profile
                </Link>
                <Link href={nav.settingsHref} className={mobileLinkClass}>
                  <Settings
                    size={16}
                    strokeWidth={1.75}
                    className="mr-2.5"
                  />
                  Account Settings
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex w-full items-center rounded-lg px-3 py-2.5 text-sm text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200"
                  >
                    <LogOut size={16} strokeWidth={1.75} className="mr-2.5" />
                    Logout
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login" className={mobileLinkClass}>
                  Sign in
                </Link>
                <Button href="/signup" className="mt-1 w-full" size="md">
                  Create account
                </Button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
