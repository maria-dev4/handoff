import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import ProfileForm from "@/components/profile/ProfileForm";
import { requireRole } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireRole("customer");

  return (
    <div>
      <PageHeader
        title="Profile"
        description="Keep your contact details current so deliveries reach you without friction."
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <ProfileForm
            user={{
              name: user.name,
              email: user.email,
              phone: user.phone || "",
              picture: user.picture || "",
            }}
          />
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-body">Account</h2>
          <dl className="mt-5 space-y-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Account type
              </dt>
              <dd className="mt-1 text-sm capitalize text-body">
                {user.role}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Status
              </dt>
              <dd className="mt-1">
                <span className="inline-flex items-center rounded-md bg-teal-tint px-2 py-0.5 text-xs font-medium text-teal-deep">
                  Active
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Sign-in method
              </dt>
              <dd className="mt-1 text-sm text-body">
                {user.googleId ? "Google or email" : "Email and password"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Member since
              </dt>
              <dd className="mt-1 text-sm text-body">
                {formatDate(user.createdAt)}
              </dd>
            </div>
          </dl>
          <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
            To change your password, sign out and use the reset link on the
            sign-in page.
          </p>
        </Card>
      </div>
    </div>
  );
}
