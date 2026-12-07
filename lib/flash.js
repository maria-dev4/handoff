export const FLASH_COOKIE = "handoff_flash";
export const FLASH_MAX_AGE = 60;
export const FLASH_MAX_MESSAGE = 300;

const TONES = ["success", "error", "info"];

function encodeBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));

  return new TextDecoder().decode(bytes);
}

export function flashCookieOptions() {
  return {
    path: "/",
    maxAge: FLASH_MAX_AGE,
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
  };
}

export function encodeFlash(flash) {
  const tone = TONES.includes(flash?.tone) ? flash.tone : "info";
  const message = String(flash?.message || "")
    .trim()
    .slice(0, FLASH_MAX_MESSAGE);

  return encodeBase64Url(JSON.stringify({ tone, message }));
}

export function decodeFlash(value) {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(decodeBase64Url(value));

    if (!parsed || typeof parsed.message !== "string") {
      return null;
    }

    const message = parsed.message.trim().slice(0, FLASH_MAX_MESSAGE);

    if (!message) {
      return null;
    }

    return {
      tone: TONES.includes(parsed.tone) ? parsed.tone : "info",
      message,
    };
  } catch {
    return null;
  }
}
