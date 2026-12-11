import { afterEach, describe, expect, it, vi } from "vitest";
import { trackParcelAction } from "@/actions/tracking";
import { AppError } from "@/lib/errors";

const lookup = vi.hoisted(() => ({ resolve: null }));

vi.mock("@/services/tracking-service", () => ({
  trackPublicParcel: (trackingId) => lookup.resolve(trackingId),
}));

vi.mock("next/headers", () => ({
  headers: async () => ({
    get: (name) => (name === "x-forwarded-for" ? "198.51.100.77" : null),
  }),
}));

function trackingForm(trackingId) {
  const data = new FormData();
  data.set("trackingId", trackingId);
  return data;
}

describe("public tracking action errors", () => {
  afterEach(() => {
    lookup.resolve = null;
    vi.restoreAllMocks();
  });

  it("passes the friendly not found message to the user", async () => {
    const message =
      "We couldn't find a parcel with that tracking ID. Check the ID and try again.";
    lookup.resolve = () => {
      throw new AppError(message, 404, "tracking_not_found");
    };

    const result = await trackParcelAction({}, trackingForm("BEC-ZZZZZZZZ"));

    expect(result.ok).toBe(false);
    expect(result.message).toBe(message);
  });

  it("logs unexpected server errors with the tracking ID", async () => {
    const error = new Error('Schema hasn\'t been registered for model "Branch".');
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    lookup.resolve = () => {
      throw error;
    };

    const result = await trackParcelAction({}, trackingForm("BEC-4F8K2M9A"));

    expect(result.ok).toBe(false);
    expect(result.message).toBe("Something went wrong. Please try again.");
    expect(logged).toHaveBeenCalledWith(
      "Public tracking lookup failed for BEC-4F8K2M9A.",
      error,
    );
  });

  it("rejects malformed IDs without calling the lookup", async () => {
    lookup.resolve = vi.fn();

    const result = await trackParcelAction({}, trackingForm("not a tracking id"));

    expect(result.ok).toBe(false);
    expect(result.fieldErrors.trackingId).toBeTruthy();
    expect(lookup.resolve).not.toHaveBeenCalled();
  });
});
