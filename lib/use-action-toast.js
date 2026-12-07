"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/ToastProvider";

export function useActionToast(state, options = {}) {
  const { showToast } = useToast();
  const router = useRouter();
  const seen = useRef(null);
  const refreshOnSuccess = Boolean(options.refreshOnSuccess);
  const successTone = options.successTone || "success";

  useEffect(() => {
    if (!state?.message) {
      return;
    }

    if (seen.current === state) {
      return;
    }

    seen.current = state;

    const tone = state.ok ? state.tone || successTone : "error";

    showToast({ tone, message: state.message });

    if (state.ok && refreshOnSuccess) {
      router.refresh();
    }
  }, [state, showToast, router, refreshOnSuccess, successTone]);
}
