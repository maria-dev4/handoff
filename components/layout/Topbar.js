import { LogOut } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Logo from "@/components/layout/Logo";
import MobileNav from "@/components/layout/MobileNav";
import { logoutAction } from "@/actions/auth";
import { ROLE_LABEL } from "@/lib/roles";

export default function Topbar({ user, role }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <p className="hidden text-sm font-medium text-muted lg:block">
          {ROLE_LABEL[role]} workspace
        </p>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="hidden min-w-0 text-right sm:block">
            <p className="truncate text-sm font-medium leading-tight text-body">
              {user.name}
            </p>
            <p className="max-w-[220px] truncate text-xs text-muted">
              {user.email}
            </p>
          </div>
          <Avatar name={user.name} src={user.picture} size={36} />
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label="Sign out"
              title="Sign out"
              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-page hover:text-body"
            >
              <LogOut size={18} strokeWidth={1.75} />
            </button>
          </form>
        </div>
      </div>
      <MobileNav role={role} />
    </header>
  );
}
