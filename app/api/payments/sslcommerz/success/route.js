import { handlePaymentCallback } from "@/services/payment-service";
import {
  readCallbackPayload,
  redirectFromCallback,
} from "../shared";

export async function POST(request) {
  const payload = await readCallbackPayload(request);

  try {
    const result = await handlePaymentCallback(payload);
    return redirectFromCallback(result);
  } catch (error) {
    console.error("SSLCommerz success callback failed", error);
    return redirectFromCallback({ outcome: "pending" });
  }
}
