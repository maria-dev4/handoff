import { CheckCircle2, CreditCard, Package, UserRound } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth/current-user";
import { formatCurrency, formatDate } from "@/lib/format";
import { countParcels } from "@/services/parcel-service";
import { getCustomerPaymentSummary } from "@/services/payment-service";

export const metadata = { title: "Overview" };

export default async function CustomerOverviewPage() {
  const user = await requireRole("customer");
  const firstName = user.name.split(" ")[0];
  const [parcelCount, paymentSummary] = await Promise.all([
    countParcels(user),
    getCustomerPaymentSummary(user),
  ]);
  const missing = [];

  if (!user.phone) {
    missing.push("mobile number");
  }
  if (!user.picture) {
    missing.push("profile picture");
  }

  return (
    <div>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description="Your Handoff account is ready. Book a parcel, follow its journey and keep your contact details up to date."
        action={
          <Button href="/dashboard/profile" variant="secondary">
            <UserRound size={16} strokeWidth={1.75} />
            Edit profile
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-body">Account details</h2>
          <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Full name
              </dt>
              <dd className="mt-1 text-sm text-body">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Email
              </dt>
              <dd className="mt-1 break-all text-sm text-body">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Mobile
              </dt>
              <dd className="mt-1 text-sm text-body">
                {user.phone || "Not added yet"}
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
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-body">Profile status</h2>
          {missing.length === 0 ? (
            <div className="mt-5 flex items-start gap-3 rounded-lg bg-teal-tint p-4 text-sm text-teal-deep">
              <CheckCircle2 size={18} strokeWidth={1.75} className="mt-0.5" />
              <p>
                Your profile is complete. Receivers and operators can reach you
                without delays.
              </p>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {user.picture
                  ? "Add your mobile number to complete your account."
                  : "Add your profile picture to complete your account."}
              </p>
              <Button href="/dashboard/profile" className="mt-5 w-full">
                Complete profile
              </Button>
            </>
          )}
        </Card>
      </div>

      <Card className="mt-4 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-tint text-teal-deep">
            <Package size={20} strokeWidth={1.75} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-body">
              {parcelCount === 0 ? "Send a parcel" : "Send another parcel"}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Book a delivery across the branch network and follow it from
              pickup to delivery.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button href="/dashboard/parcels/new">Book a parcel</Button>
          <Button href="/dashboard/parcels" variant="secondary">
            My parcels
          </Button>
        </div>
      </Card>

      <Card className="mt-4 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-tint text-teal-deep">
              <CreditCard size={20} strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-body">Payments</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {paymentSummary.pendingCount > 0
                  ? `${paymentSummary.pendingCount} prepaid ${
                      paymentSummary.pendingCount === 1
                        ? "booking is"
                        : "bookings are"
                    } still waiting for payment.`
                  : "Your prepaid charges are settled. Review every online payment and cash collection here."}
              </p>
            </div>
          </div>
          <Button href="/dashboard/payments" variant="secondary">
            Payment history
          </Button>
        </div>

        <dl className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Paid online
            </dt>
            <dd className="mt-1 text-lg font-semibold tracking-tight text-body">
              {formatCurrency(paymentSummary.paid)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Pending prepaid
            </dt>
            <dd className="mt-1 text-lg font-semibold tracking-tight text-body">
              {formatCurrency(paymentSummary.pending)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              COD collected
            </dt>
            <dd className="mt-1 text-lg font-semibold tracking-tight text-body">
              {formatCurrency(paymentSummary.codCollected)}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
