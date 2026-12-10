import { homeForRole } from "@/lib/roles";

export function publicNavFor(user) {
  if (!user) {
    return { signedIn: false, dashboardHref: null };
  }

  return { signedIn: true, dashboardHref: homeForRole(user.role) };
}
