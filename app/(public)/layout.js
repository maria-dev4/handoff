import Link from "next/link";
import Logo from "@/components/layout/Logo";

export default function PublicLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-charcoal">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo inverted />
          <div className="flex items-center gap-1 sm:gap-3">
            <Link
              href="/login"
              className="focus-ring rounded-lg px-3 py-2 text-sm text-white/75 transition-colors hover:text-white"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="focus-ring inline-flex h-9 items-center rounded-lg bg-teal px-3.5 text-sm font-medium text-ink transition-colors hover:bg-teal-hover"
            >
              Create account
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Logo />
          <p className="text-xs text-muted">
            © {new Date().getFullYear()} Bangla Express Courier Ltd.
          </p>
        </div>
      </footer>
    </div>
  );
}
