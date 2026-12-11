import Link from "next/link";
import Logo from "@/components/layout/Logo";
import PublicNavbar from "@/components/layout/PublicNavbar";
import { getCurrentUser } from "@/lib/auth/current-user";
import { publicNavFor } from "@/lib/public-nav";

export default async function PublicLayout({ children }) {
  const user = await getCurrentUser();
  const nav = publicNavFor(user);

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar nav={nav} />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Logo />
          <nav
            aria-label="Footer"
            className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted"
          >
            <Link href="/track" className="focus-ring rounded hover:text-body">
              Track a parcel
            </Link>
            <Link
              href="/branches"
              className="focus-ring rounded hover:text-body"
            >
              Branches
            </Link>
            <Link href="/login" className="focus-ring rounded hover:text-body">
              Sign in
            </Link>
          </nav>
          <p className="text-xs text-muted">
            © {new Date().getFullYear()} Bangla Express Courier Ltd.
          </p>
        </div>
      </footer>
    </div>
  );
}
