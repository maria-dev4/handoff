import Link from "next/link";
import Card from "@/components/ui/Card";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "";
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
