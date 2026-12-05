import {
  Building2,
  LayoutDashboard,
  UserCog,
  UserRound,
  Users,
} from "lucide-react";

export const NAV = {
  customer: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ],
  operator: [{ href: "/operator", label: "Overview", icon: LayoutDashboard }],
  admin: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/branches", label: "Branches", icon: Building2 },
    { href: "/admin/operators", label: "Operators", icon: UserCog },
    { href: "/admin/users", label: "Users", icon: Users },
  ],
};
