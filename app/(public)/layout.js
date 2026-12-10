import Link from "next/link";
import Logo from "@/components/layout/Logo";
import Button from "@/components/ui/Button";
import { getCurrentUser } from "@/lib/auth/current-user";
import { publicNavFor } from "@/lib/public-nav";

export default async function PublicLayout({ children }) {
  const user = await getCurrentUser();
  const nav = publicNavFor(user);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-charcoal">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Logo inverted />
          <div className="flex items-center gap-0.5 sm:gap-2">
            <Link
              href="/track"
              className="focus-ring rounded-lg px-2.5 py-2 text-xs text-white/75 transition-colors hover:text-white sm:text-sm"
            >
              Track
            </Link>
            <Link
              href="/branches"
              className="focus-ring rounded-lg px-2.5 py-2 text-xs text-white/75 transition-colors hover:text-white sm:text-sm"
            >
              Branches
            </Link>
            {nav.signedIn ? (
              <Button href={nav.dashboardHref} size="sm" className="ml-1">
                Dashboard
              </Button>
            ) : (
              <>
                <Link
                  href="/login"
                  className="focus-ring hidden rounded-lg px-2.5 py-2 text-sm text-white/75 transition-colors hover:text-white sm:inline-flex"
                >
                  Sign in
                </Link>
                <Button href="/signup" size="sm" className="ml-1">
                  Create account
                </Button>
              </>
            )}
          </div>
        </div>
      </header>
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
