import { describe, expect, it } from "vitest";
import { clampPage, pageMeta } from "@/lib/pagination";
import { escapeRegex, searchFilter } from "@/lib/search";
import { branchSchema, branchStatusSchema } from "@/lib/validators/branch";
import {
  createOperatorSchema,
  updateOperatorSchema,
} from "@/lib/validators/operator";
import { userStatusSchema } from "@/lib/validators/user";

const branchId = "64b7f0f0f0f0f0f0f0f0f0f0";

const validBranch = {
  name: "Dhanmondi Branch",
  code: "dhk-dhn",
  division: "Dhaka",
  district: "Dhaka",
  address: "House 12, Road 7, Dhanmondi",
  phone: "01712345678",
  lat: "23.7461",
  lng: "90.3742",
  isActive: "on",
};

const validOperator = {
  name: "Tanvir Hasan",
  email: "Tanvir@Example.com",
  phone: "01812345678",
  password: "secret123",
  branchId,
};

describe("branch validators", () => {
  it("normalizes the code and coordinates", () => {
    const result = branchSchema.safeParse(validBranch);
    expect(result.success).toBe(true);
    expect(result.data.code).toBe("DHK-DHN");
    expect(result.data.lat).toBe(23.7461);
    expect(result.data.lng).toBe(90.3742);
    expect(result.data.isActive).toBe(true);
  });

  it("requires a district inside the selected division", () => {
    const result = branchSchema.safeParse({
      ...validBranch,
      division: "Sylhet",
      district: "Dhaka",
    });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].path[0]).toBe("district");
  });

  it("accepts blank coordinates or requires both", () => {
    const blank = branchSchema.safeParse({
      ...validBranch,
      lat: "",
      lng: "",
    });
    expect(blank.success).toBe(true);
    expect(blank.data.lat).toBeUndefined();
    expect(blank.data.lng).toBeUndefined();

    const half = branchSchema.safeParse({ ...validBranch, lng: "" });
    expect(half.success).toBe(false);
    expect(half.error.issues[0].path[0]).toBe("lat");
  });

  it("defaults a missing checkbox to inactive and rejects bad phones", () => {
    const result = branchSchema.safeParse({
      ...validBranch,
      isActive: undefined,
    });
    expect(result.success).toBe(true);
    expect(result.data.isActive).toBe(false);

    expect(
      branchSchema.safeParse({ ...validBranch, phone: "12345" }).success,
    ).toBe(false);
  });

  it("parses the branch status toggle", () => {
    expect(branchStatusSchema.safeParse({ isActive: "true" }).data.isActive).toBe(
      true,
    );
    expect(
      branchStatusSchema.safeParse({ isActive: "false" }).data.isActive,
    ).toBe(false);
    expect(branchStatusSchema.safeParse({}).data.isActive).toBe(false);
  });
});

describe("operator validators", () => {
  it("accepts a valid operator and normalizes the email", () => {
    const result = createOperatorSchema.safeParse(validOperator);
    expect(result.success).toBe(true);
    expect(result.data.email).toBe("tanvir@example.com");
  });

  it("requires a strong password and a full branch id", () => {
    expect(
      createOperatorSchema.safeParse({ ...validOperator, password: "short1" })
        .success,
    ).toBe(false);
    expect(
      createOperatorSchema.safeParse({ ...validOperator, password: "letters" })
        .success,
    ).toBe(false);
    expect(
      createOperatorSchema.safeParse({ ...validOperator, branchId: "b1" })
        .success,
    ).toBe(false);
  });

  it("updates without email or password", () => {
    const result = updateOperatorSchema.safeParse({
      name: "Tanvir Hasan",
      phone: "",
      branchId,
    });
    expect(result.success).toBe(true);
    expect(result.data.phone).toBeUndefined();
  });
});

describe("user validators", () => {
  it("only accepts the three account statuses", () => {
    expect(userStatusSchema.safeParse({ status: "suspended" }).success).toBe(
      true,
    );
    expect(userStatusSchema.safeParse({ status: "deleted" }).success).toBe(
      false,
    );
  });
});

describe("list helpers", () => {
  it("clamps page numbers and derives pagination metadata", () => {
    expect(clampPage("2")).toBe(2);
    expect(clampPage("-1")).toBe(1);
    expect(clampPage("abc")).toBe(1);

    expect(pageMeta(0, 3)).toMatchObject({ page: 1, pages: 1, skip: 0 });
    expect(pageMeta(25, 9)).toMatchObject({ page: 3, pages: 3, skip: 20 });
  });

  it("escapes regular expression characters in search terms", () => {
    expect(escapeRegex("a+b")).toBe("a\\+b");

    const filter = searchFilter(["name"], "a+b");
    const pattern = filter.$or[0].name;
    expect(pattern.test("A+B")).toBe(true);
    expect(pattern.test("aab")).toBe(false);
    expect(searchFilter(["name"], "   ")).toBeNull();
  });
});
