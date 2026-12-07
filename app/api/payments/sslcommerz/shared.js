import { NextResponse } from "next/server";
import { appUrl } from "@/lib/env";
import { FLASH_COOKIE, encodeFlash, flashCookieOptions } from "@/lib/flash";
import { paymentFlash } from "@/lib/payment-flash";

export async function readCallbackPayload(request) {
  const form = await request.formData();
  return Object.fromEntries(form.entries());
}

export function redirectFromCallback(result) {
  const path = result?.parcelId
    ? `/dashboard/parcels/${result.parcelId}`
    : "/dashboard/parcels";
  const url = new URL(path, appUrl());
  const response = NextResponse.redirect(url, 303);

  response.cookies.set(
    FLASH_COOKIE,
    encodeFlash(paymentFlash(result?.outcome)),
    flashCookieOptions(),
  );

  return response;
}
