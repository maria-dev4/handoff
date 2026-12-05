import Button from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="text-center">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-teal-deep">
          404
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-body">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-muted">
          The page you are looking for does not exist or has moved.
        </p>
        <Button href="/" className="mt-6">
          Back to home
        </Button>
      </div>
    </div>
  );
}
