import {
  Building2,
  CreditCard,
  LayoutDashboard,
  Package,
  UserCog,
  UserRound,
  Users,
} from "lucide-react";

export const NAV = {
  customer: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/parcels", label: "My parcels", icon: Package },
    { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ],
  operator: [
    { href: "/operator", label: "Overview", icon: LayoutDashboard },
    { href: "/operator/parcels", label: "Parcels", icon: Package },
  ],
  admin: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/parcels", label: "Parcels", icon: Package },
    { href: "/admin/payments", label: "Payments", icon: CreditCard },
    { href: "/admin/branches", label: "Branches", icon: Building2 },
    { href: "/admin/operators", label: "Operators", icon: UserCog },
    { href: "/admin/users", label: "Users", icon: Users },
  ],
};
