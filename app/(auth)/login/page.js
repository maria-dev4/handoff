import Link from "next/link";
import Alert from "@/components/ui/Alert";
import Card from "@/components/ui/Card";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = { title: "Sign in" };

const oauthMessages = {
  google_unavailable:
    "Google sign-in is not configured yet. Use your email and password.",
  google_failed: "Google sign-in failed. Please try again.",
  google_denied: "Google sign-in was cancelled.",
  google_unverified: "Your Google email is not verified.",
  account_inactive: "This account is not active. Please contact support.",
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "";
  const error = typeof params.error === "string" ? params.error : "";
  const reset = params.reset === "1";
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-body">
        Welcome back
      </h1>
      <p className="mt-1 text-sm text-muted">
        Sign in to manage your deliveries.
      </p>

      {reset ? (
        <Alert tone="success" className="mt-5">
          Your password has been updated. Sign in with your new password.
        </Alert>
      ) : null}

      {error && oauthMessages[error] ? (
        <Alert tone="error" className="mt-5">
          {oauthMessages[error]}
        </Alert>
      ) : null}

      <LoginForm next={next} googleEnabled={googleEnabled} />

      <p className="mt-6 text-center text-sm text-muted">
        New to Handoff?{" "}
        <Link
          href="/signup"
          className="font-medium text-teal-deep transition-colors hover:text-teal"
        >
          Create an account
        </Link>
      </p>
    </Card>
  );
}
