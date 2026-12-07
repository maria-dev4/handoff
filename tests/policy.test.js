import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { authorize, can, parcelScope } from "@/lib/policy";

const customer = { _id: "c1", role: "customer" };
const otherCustomer = { _id: "c2", role: "customer" };
const operator = { _id: "o1", role: "operator", branch: "b1" };
const otherOperator = { _id: "o2", role: "operator", branch: "b3" };
const admin = { _id: "a1", role: "admin" };

const parcel = {
  customer: "c1",
  originBranch: "b1",
  destinationBranch: "b2",
  status: "booked",
  paymentStatus: "unpaid",
};

describe("policy", () => {
  it("allows every authenticated role to update their profile", () => {
    expect(can(customer, "profile:update")).toBe(true);
    expect(can(operator, "profile:update")).toBe(true);
    expect(can(admin, "profile:update")).toBe(true);
    expect(can(null, "profile:update")).toBe(false);
  });

  it("limits admin and operator workspaces by role", () => {
    expect(can(admin, "admin:read")).toBe(true);
    expect(can(customer, "admin:read")).toBe(false);
    expect(can(operator, "operator:read")).toBe(true);
    expect(can(customer, "operator:read")).toBe(false);
  });

  it("only lets customers create parcels", () => {
    expect(can(customer, "parcel:create")).toBe(true);
    expect(can(operator, "parcel:create")).toBe(false);
    expect(can(admin, "parcel:create")).toBe(false);
  });

  it("scopes parcel reads to the owner, branch operators and admins", () => {
    expect(can(customer, "parcel:read", parcel)).toBe(true);
    expect(can(otherCustomer, "parcel:read", parcel)).toBe(false);
    expect(can(operator, "parcel:read", parcel)).toBe(true);
    expect(can(otherOperator, "parcel:read", parcel)).toBe(false);
    expect(can(admin, "parcel:read", parcel)).toBe(true);
  });

  it("applies cancellation rules by owner, status and role", () => {
    expect(can(customer, "parcel:cancel", parcel)).toBe(true);
    expect(can(otherCustomer, "parcel:cancel", parcel)).toBe(false);
    expect(
      can(customer, "parcel:cancel", { ...parcel, status: "received_at_origin" }),
    ).toBe(false);
    expect(
      can(admin, "parcel:cancel", { ...parcel, status: "in_transit" }),
    ).toBe(true);
    expect(
      can(admin, "parcel:cancel", { ...parcel, status: "delivered" }),
    ).toBe(false);
  });

  it("only initiates payment for the owner on an unpaid parcel", () => {
    expect(can(customer, "payment:initiate", parcel)).toBe(true);
    expect(
      can(customer, "payment:initiate", { ...parcel, paymentStatus: "paid" }),
    ).toBe(false);
    expect(can(operator, "payment:initiate", parcel)).toBe(false);
  });

  it("scopes COD collection to branch operators and admins", () => {
    expect(can(operator, "cod:collect", parcel)).toBe(true);
    expect(can(otherOperator, "cod:collect", parcel)).toBe(false);
    expect(can(customer, "cod:collect", parcel)).toBe(false);
    expect(can(admin, "cod:collect", parcel)).toBe(true);
  });

  it("throws typed errors from authorize", () => {
    expect(() => authorize(null, "profile:update")).toThrow(AppError);
    expect(() => authorize(customer, "admin:read")).toThrow(AppError);
    expect(() => authorize(customer, "profile:update")).not.toThrow();
  });

  it("builds scoped list filters", () => {
    expect(parcelScope(admin)).toEqual({});
    expect(parcelScope(customer)).toEqual({ customer: "c1" });
    expect(parcelScope(operator)).toEqual({
      $or: [{ originBranch: "b1" }, { destinationBranch: "b1" }],
    });
  });
});
