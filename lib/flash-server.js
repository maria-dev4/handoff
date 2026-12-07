import { cookies } from "next/headers";
import {
  FLASH_COOKIE,
  encodeFlash,
  flashCookieOptions,
} from "@/lib/flash";

export async function setFlash(flash) {
  const store = await cookies();
  store.set(FLASH_COOKIE, encodeFlash(flash), flashCookieOptions());
}
