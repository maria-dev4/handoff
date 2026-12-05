import Link from "next/link";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { isResetTokenValid } from "@/services/auth-service";

export const metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ params }) {
  const { token } = await params;
  const valid = await isResetTokenValid(token);

  if (!valid) {
    return (
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-body">
          Link expired
        </h1>
        <Alert tone="error" className="mt-5">
          This password reset link is invalid, expired or has already been
          used.
        </Alert>
        <Button href="/forgot-password" className="mt-6 w-full">
          Request a new link
        </Button>
        <p className="mt-6 text-center text-sm text-muted">
          <Link
            href="/login"
            className="font-medium text-teal-deep transition-colors hover:text-teal"
          >
            Back to sign in
          </Link>
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-body">
        Choose a new password
      </h1>
      <p className="mt-1 text-sm text-muted">
        Your new password signs out any other active sessions.
      </p>

      <ResetPasswordForm token={token} />
    </Card>
  );
}
