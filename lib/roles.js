export const ROLES = {
  CUSTOMER: "customer",
  OPERATOR: "operator",
  ADMIN: "admin",
};

export const ROLE_HOME = {
  customer: "/dashboard",
  operator: "/operator",
  admin: "/admin",
};

export const ROLE_LABEL = {
  customer: "Customer",
  operator: "Operator",
  admin: "Administrator",
};

export function homeForRole(role) {
  return ROLE_HOME[role] || "/dashboard";
}
