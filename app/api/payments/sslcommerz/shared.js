import { NextResponse } from "next/server";
import { appUrl } from "@/lib/env";

export async function readCallbackPayload(request) {
  const form = await request.formData();
  return Object.fromEntries(form.entries());
}

export function redirectFromCallback(result) {
  const path = result?.parcelId
    ? `/dashboard/parcels/${result.parcelId}`
    : "/dashboard/parcels";
  const url = new URL(path, appUrl());

  url.searchParams.set("payment", result?.outcome || "pending");

  return NextResponse.redirect(url, 303);
}
