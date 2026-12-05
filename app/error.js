"use client";

import Button from "@/components/ui/Button";

export default function ErrorPage({ reset }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-teal-deep">
          Something went wrong
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-body">
          We could not load this page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Please try again. If the problem continues, sign in again or come
          back in a moment.
        </p>
        <Button onClick={reset} className="mt-6">
          Try again
        </Button>
      </div>
    </div>
  );
}
