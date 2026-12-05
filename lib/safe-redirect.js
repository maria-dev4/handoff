export function safeRedirectPath(value, fallback) {
  if (typeof value !== "string") {
    return fallback;
  }

  const raw = value.trim();
  if (!raw) {
    return fallback;
  }

  try {
    const url = new URL(raw, "http://handoff.local");
    if (url.origin !== "http://handoff.local") {
      return fallback;
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
