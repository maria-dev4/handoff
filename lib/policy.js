import { ROLES } from "@/lib/roles";
import { forbidden, unauthorized } from "@/lib/errors";

const isAdmin = (user) => user.role === ROLES.ADMIN;
const isOperator = (user) => user.role === ROLES.OPERATOR;
const isCustomer = (user) => user.role === ROLES.CUSTOMER;

function idOf(value) {
  if (!value) {
    return null;
  }
  return String(value._id ?? value);
}

function isOwner(user, parcel) {
  return idOf(parcel.customer) === idOf(user._id);
}

function isBranchOperator(user, parcel) {
  if (!isOperator(user)) {
    return false;
  }

  const branchId = idOf(user.branch);
  if (!branchId) {
    return false;
  }

  return (
    idOf(parcel.originBranch) === branchId ||
    idOf(parcel.destinationBranch) === branchId
  );
}

const rules = {
  "profile:update": () => true,
  "dashboard:read": () => true,
  "admin:read": (user) => isAdmin(user),
  "operator:read": (user) => isOperator(user),
  "parcel:create": (user) => isCustomer(user),
  "parcel:list": (user) => Boolean(user),
  "parcel:read": (user, parcel) =>
    isAdmin(user) || isOwner(user, parcel) || isBranchOperator(user, parcel),
  "parcel:cancel": (user, parcel) => {
    if (isAdmin(user)) {
      return !["delivered", "cancelled"].includes(parcel.status);
    }
    return (
      isCustomer(user) &&
      isOwner(user, parcel) &&
      parcel.status === "booked"
    );
  },
  "parcel:transition": (user, parcel) =>
    isAdmin(user) || isBranchOperator(user, parcel),
  "cod:collect": (user, parcel) =>
    isAdmin(user) || (isOperator(user) && isBranchOperator(user, parcel)),
  "payment:initiate": (user, parcel) =>
    isCustomer(user) &&
    isOwner(user, parcel) &&
    parcel.paymentStatus === "unpaid" &&
    !["delivered", "cancelled"].includes(parcel.status),
  "payment:read": (user, parcel) =>
    isAdmin(user) || isOwner(user, parcel),
  "payment:list": (user) => isCustomer(user) || isAdmin(user),
  "branch:manage": (user) => isAdmin(user),
  "branch:read": () => true,
  "operator:manage": (user) => isAdmin(user),
  "user:manage": (user) => isAdmin(user),
};

export function can(user, action, resource) {
  if (!user) {
    return false;
  }

  const rule = rules[action];
  if (!rule) {
    return false;
  }

  return Boolean(rule(user, resource));
}

export function authorize(user, action, resource) {
  if (!user) {
    throw unauthorized();
  }

  if (!can(user, action, resource)) {
    throw forbidden();
  }

  return user;
}

export function parcelScope(user) {
  if (isAdmin(user)) {
    return {};
  }

  if (isOperator(user)) {
    const branchId = idOf(user.branch);
    if (!branchId) {
      return { _id: null };
    }
    return {
      $or: [{ originBranch: branchId }, { destinationBranch: branchId }],
    };
  }

  return { customer: idOf(user._id) };
}
