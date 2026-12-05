import Link from "next/link";
import Card from "@/components/ui/Card";
import SignupForm from "@/components/auth/SignupForm";

export const metadata = { title: "Create account" };

export default function SignupPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-body">
        Create your account
      </h1>
      <p className="mt-1 text-sm text-muted">
        Book parcels and follow every delivery in one place.
      </p>

      <SignupForm googleEnabled={googleEnabled} />

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-teal-deep transition-colors hover:text-teal"
        >
          Sign in
        </Link>
      </p>
    </Card>
  );
}
