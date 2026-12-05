import { headers } from "next/headers";

export async function clientIp() {
  const store = await headers();
  const forwarded = store.get("x-forwarded-for");

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  return store.get("x-real-ip") || "unknown";
}
