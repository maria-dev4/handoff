import Link from "next/link";
import Card from "@/components/ui/Card";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-body">
        Reset your password
      </h1>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Enter your email and we&apos;ll send you a link to choose a new
        password.
      </p>

      <ForgotPasswordForm />

      <p className="mt-6 text-center text-sm text-muted">
        Remembered it?{" "}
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
