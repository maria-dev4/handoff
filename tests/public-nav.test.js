import { describe, expect, it } from "vitest";
import { publicNavFor } from "@/lib/public-nav";

describe("public navigation session state", () => {
  it("keeps sign in and sign up for visitors", () => {
    expect(publicNavFor(null)).toEqual({
      signedIn: false,
      dashboardHref: null,
      name: null,
      email: null,
      picture: null,
      profileHref: null,
      settingsHref: null,
    });
  });

  it("points signed-in users at their role dashboard", () => {
    expect(
      publicNavFor({
        role: "customer",
        name: "Test Customer",
        email: "customer@test.dev",
        picture: null,
      }),
    ).toEqual({
      signedIn: true,
      dashboardHref: "/dashboard",
      name: "Test Customer",
      email: "customer@test.dev",
      picture: null,
      profileHref: "/dashboard/profile",
      settingsHref: "/dashboard/profile",
    });
    expect(
      publicNavFor({
        role: "operator",
        name: "Test Operator",
        email: "operator@test.dev",
        picture: "https://example.com/operator.png",
      }),
    ).toEqual({
      signedIn: true,
      dashboardHref: "/operator",
      name: "Test Operator",
      email: "operator@test.dev",
      picture: "https://example.com/operator.png",
      profileHref: "/operator",
      settingsHref: "/operator",
    });
    expect(
      publicNavFor({
        role: "admin",
        name: "Test Admin",
        email: "admin@test.dev",
        picture: null,
      }),
    ).toEqual({
      signedIn: true,
      dashboardHref: "/admin",
      name: "Test Admin",
      email: "admin@test.dev",
      picture: null,
      profileHref: "/admin",
      settingsHref: "/admin",
    });
  });
});
