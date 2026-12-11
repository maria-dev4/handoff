import { homeForRole } from "@/lib/roles";

export function publicNavFor(user) {
  if (!user) {
    return {
      signedIn: false,
      dashboardHref: null,
      name: null,
      email: null,
      picture: null,
      profileHref: null,
      settingsHref: null,
    };
  }

  const dashboardHref = homeForRole(user.role);
  const profileHref =
    user.role === "customer" ? "/dashboard/profile" : dashboardHref;

  return {
    signedIn: true,
    dashboardHref,
    name: user.name,
    email: user.email ?? null,
    picture: user.picture ?? null,
    profileHref,
    settingsHref: profileHref,
  };
}
