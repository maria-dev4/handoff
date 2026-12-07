"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { FLASH_COOKIE, decodeFlash } from "@/lib/flash";

const ToastContext = createContext(null);

const TONES = {
  success: {
    border: "border-teal",
    icon: "bg-teal/15 text-teal",
    Icon: CheckCircle2,
  },
  error: {
    border: "border-status-failed-ink",
    icon: "bg-status-failed text-status-failed-ink",
    Icon: AlertCircle,
  },
  info: {
    border: "border-status-out-ink",
    icon: "bg-status-out text-status-out-ink",
    Icon: Info,
  },
};

function readFlash() {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = `${FLASH_COOKIE}=`;
  const entry = document.cookie
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(prefix));

  if (!entry) {
    return null;
  }

  return decodeFlash(entry.slice(prefix.length));
}

function clearFlash() {
  document.cookie = `${FLASH_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`;
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used inside ToastProvider.");
  }

  return context;
}

export default function ToastProvider({ children }) {
  const pathname = usePathname();
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((toast) => {
    const message = String(toast?.message || "").trim();

    if (!message) {
      return null;
    }

    const tone = TONES[toast?.tone] ? toast.tone : "info";
    const id = ++counter.current;

    setToasts((current) => [...current, { id, tone, message }]);

    setTimeout(
      () => {
        setToasts((current) => current.filter((item) => item.id !== id));
      },
      tone === "error" ? 7000 : 5000,
    );

    return id;
  }, []);

  useEffect(() => {
    const flash = readFlash();

    if (!flash) {
      return;
    }

    clearFlash();
    showToast(flash);
  }, [pathname, showToast]);

  const value = useMemo(() => ({ showToast, dismiss }), [showToast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end"
      >
        {toasts.map((toast) => {
          const tone = TONES[toast.tone] || TONES.info;
          const Icon = tone.Icon;

          return (
            <div
              key={toast.id}
              role={toast.tone === "error" ? "alert" : "status"}
              className={`toast-enter pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border-l-4 bg-charcoal p-4 text-white shadow-lift ${tone.border}`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone.icon}`}
              >
                <Icon size={17} strokeWidth={2} />
              </span>
              <p className="min-w-0 flex-1 text-sm leading-relaxed">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="focus-ring -m-1 rounded-md p-1 text-white/60 transition-colors hover:text-white"
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
