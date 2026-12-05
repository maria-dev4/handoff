import { LayoutDashboard, UserRound } from "lucide-react";

export const NAV = {
  customer: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ],
  operator: [{ href: "/operator", label: "Overview", icon: LayoutDashboard }],
  admin: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }],
};
