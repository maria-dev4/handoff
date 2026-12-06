import { NextResponse } from "next/server";
import { handlePaymentCallback } from "@/services/payment-service";
import { readCallbackPayload } from "../shared";

export async function POST(request) {
  try {
    const payload = await readCallbackPayload(request);
    await handlePaymentCallback(payload);
    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("SSLCommerz IPN failed", error);
    return new NextResponse("Retry", { status: 503 });
  }
}
