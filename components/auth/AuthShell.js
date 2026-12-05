import Link from "next/link";
import Logo from "@/components/layout/Logo";

export default function AuthShell({ children }) {
  return (
    <div className="min-h-screen bg-page lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-charcoal lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full border border-teal/10" />
        <Logo inverted />
        <div className="max-w-md">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-teal">
            Bangla Express Courier
          </p>
          <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-white xl:text-4xl">
            Every parcel,
            <br />
            one clear journey.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/55">
            Book, track and manage deliveries across all 64 districts of
            Bangladesh from a single dashboard.
          </p>
        </div>
        <p className="text-xs text-white/35">
          © {new Date().getFullYear()} Bangla Express Courier Ltd.
        </p>
      </aside>
      <main className="flex min-h-screen flex-col px-4 py-6 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between lg:hidden">
          <Logo />
          <Link
            href="/"
            className="text-sm text-muted transition-colors hover:text-body"
          >
            Home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
