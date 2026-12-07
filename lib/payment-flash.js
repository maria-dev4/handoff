const PAYMENT_FLASH = {
  success: {
    tone: "success",
    message: "Payment received. This parcel is now paid.",
  },
  pending: {
    tone: "info",
    message:
      "We are still confirming your payment. Refresh in a moment to see the latest status.",
  },
  cancelled: {
    tone: "info",
    message: "Payment was cancelled. Your booking is saved and you can pay later.",
  },
  failed: {
    tone: "error",
    message:
      "The payment was not completed. Your booking is saved and you can try again.",
  },
  invalid: {
    tone: "error",
    message:
      "We could not confirm that payment. Nothing was changed and your booking is still unpaid.",
  },
  error: {
    tone: "error",
    message:
      "We could not reach the payment confirmation service. Your booking is saved; please try again shortly.",
  },
};

export function paymentFlash(outcome) {
  return PAYMENT_FLASH[outcome] || PAYMENT_FLASH.pending;
}
