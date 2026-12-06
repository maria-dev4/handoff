import { AppError } from "@/lib/errors";

const SANDBOX_BASE = "https://sandbox.sslcommerz.com";
const LIVE_BASE = "https://securepay.sslcommerz.com";
const TIMEOUT_MS = 15000;

function unavailable() {
  return new AppError(
    "Online payments are not configured right now.",
    503,
    "payment_unavailable",
  );
}

function gatewayError() {
  return new AppError(
    "The payment gateway is unavailable. Please try again.",
    502,
    "payment_gateway_unavailable",
  );
}

export function sslcommerzConfig() {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

  if (!storeId || !storePassword) {
    throw unavailable();
  }

  const sandbox =
    String(process.env.SSLCOMMERZ_SANDBOX ?? "true").toLowerCase() !== "false";

  return {
    storeId,
    storePassword,
    sandbox,
    baseUrl: sandbox ? SANDBOX_BASE : LIVE_BASE,
  };
}

async function readJson(response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function createPaymentSession(payload) {
  const config = sslcommerzConfig();
  let response;

  try {
    response = await fetch(`${config.baseUrl}/gwprocess/v4/api.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error("SSLCommerz session request failed", error);
    throw gatewayError();
  }

  const data = await readJson(response);

  if (!response.ok || !data) {
    throw gatewayError();
  }

  return data;
}

export async function validateTransaction(valId) {
  const config = sslcommerzConfig();
  const url = new URL(
    `${config.baseUrl}/validator/api/validationserverAPI.php`,
  );

  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", config.storeId);
  url.searchParams.set("store_passwd", config.storePassword);
  url.searchParams.set("format", "json");
  url.searchParams.set("v", "1");

  let response;

  try {
    response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error("SSLCommerz validation request failed", error);
    throw gatewayError();
  }

  const data = await readJson(response);

  if (!response.ok || !data) {
    throw gatewayError();
  }

  return data;
}
