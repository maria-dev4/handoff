import { describe, expect, it } from "vitest";
import { publicNavFor } from "@/lib/public-nav";

describe("public navigation session state", () => {
  it("keeps sign in and sign up for visitors", () => {
    expect(publicNavFor(null)).toEqual({
      signedIn: false,
      dashboardHref: null,
    });
  });

  it("points signed-in users at their role dashboard", () => {
    expect(publicNavFor({ role: "customer" })).toEqual({
      signedIn: true,
      dashboardHref: "/dashboard",
    });
    expect(publicNavFor({ role: "operator" })).toEqual({
      signedIn: true,
      dashboardHref: "/operator",
    });
    expect(publicNavFor({ role: "admin" })).toEqual({
      signedIn: true,
      dashboardHref: "/admin",
    });
  });
});
