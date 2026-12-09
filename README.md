# Handoff

Handoff is a courier management platform for **Bangla Express Courier Ltd.** It covers the full parcel journey: public tracking, customer booking and online payment, branch operations, and admin oversight across all 64 districts of Bangladesh.

The app is built with Next.js App Router, MongoDB, Mongoose, Tailwind CSS, and SSLCommerz sandbox payments. It is designed to run locally and to deploy on Vercel with MongoDB Atlas.

## Features by role

### Visitor

- Landing page with the delivery charge calculator.
- Public parcel tracking by tracking ID.
- Branch coverage map using Leaflet and OpenStreetMap.
- Coverage details for all 8 divisions and 64 districts.

### Customer

- Sign up, sign in, Google sign-in, and password reset.
- Book a parcel with an origin branch, destination branch, receiver details, weight, and payment method.
- See the delivery charge before booking. Charges are stored as a snapshot on the parcel.
- Pay the delivery charge online through SSLCommerz.
- Finish an unpaid prepaid booking later without creating another parcel.
- View parcels, filter by status or payment method, and open the tracking timeline.
- Cancel a parcel only while it is still booked.
- View payment history, pending prepaid bookings, and payment summary cards.
- Update name, phone, and profile picture.

### Branch operator

- Dashboard scoped to the operator's own branch.
- Counts for received, ready to send, arriving, out for delivery, delivered, failed, and COD collected.
- Parcel desk tabs: at my branch, incoming, booked here, and destined here.
- Receive at origin, dispatch to destination, receive incoming, send out for delivery, deliver, fail with a reason, and retry.
- Record cash collected on a COD parcel before delivery.
- Every action is limited to parcels connected to the operator's branch.

### Administrator

- Dashboard totals for customers, operators, branches, parcels, in transit, delivered, failed, prepaid revenue, pending prepaid, and COD collected.
- Parcel oversight with search, filters, pagination, detail inspection, and cancellation where the rules allow.
- Payment monitoring for every online payment outcome and every COD amount collected on delivered parcels.
- Branch management: create, edit, activate, and deactivate branches.
- Operator management: create, assign one branch, change branch, suspend, and reactivate.
- User management: search, filter by role and status, suspend, deactivate, and reactivate.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 15 App Router with JavaScript |
| UI | React 19, Tailwind CSS, lucide-react |
| Database | MongoDB with Mongoose |
| Authentication | Email/password with bcryptjs, Google OAuth, JWT session in an httpOnly cookie |
| Validation | Zod |
| Payments | SSLCommerz sandbox |
| Maps | Leaflet with OpenStreetMap tiles |
| Email | Nodemailer |
| Tests | Vitest with mongodb-memory-server |

## Getting started

### Prerequisites

- Node.js 20 or newer.
- npm 10 or newer.
- MongoDB running locally, or a MongoDB Atlas connection string.
- Optional: Google OAuth credentials for Google sign-in.
- Optional: SMTP credentials for password-reset emails.
- Optional: SSLCommerz sandbox credentials for online payments.

### 1. Install dependencies

```powershell
cd D:\handoff
npm ci
```

`npm ci` uses the committed `package-lock.json`. Use `npm install` only when intentionally changing dependencies.

### 2. Create the environment file

Copy `.env.example` to `.env.local`, then fill in the values.

```powershell
Copy-Item .env.example .env.local
```

Generate a session secret:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Put the output into `SESSION_SECRET`. Never commit `.env.local`.

### 3. Point the app at MongoDB

Use a local MongoDB instance:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/handoff
```

Or use MongoDB Atlas:

```dotenv
MONGODB_URI=<your-atlas-connection-string>
```

### 4. Seed the demo data

The seed creates the demo branches and the operator and customer demo accounts. It creates or resets the admin demo account only when an admin password is supplied through `SEED_ADMIN_PASSWORD`.

Set the password for the current PowerShell session without putting it in the command line:

```powershell
$secure = Read-Host "Admin password" -AsSecureString
$env:SEED_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $secure).Password
npm run seed
Remove-Item Env:\SEED_ADMIN_PASSWORD
```

The admin password must be 8 to 72 characters and include at least one letter and one number. If `SEED_ADMIN_PASSWORD` is not set, the seed skips the admin account and prints a clear message. Any existing admin account is left untouched, so you can still sign in with the password you set earlier.

The seed is safe to run more than once. It updates the demo accounts and branches, removes previous `DEMO*` parcels, and recreates the demo lifecycle. It does not remove real users, branches, parcels, payments, or COD records.

### 5. Start the app

```powershell
npm run dev
```

Open `http://localhost:3000`.

### 6. Optional: create another admin

```powershell
npm run admin:create -- admin@example.com "strong-password-1" "Admin Name"
```

Password rules: 8 to 72 characters, at least one letter and one number.

## Environment variables

Create `.env.local` with these names. Values are intentionally blank here.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `SESSION_SECRET` | Secret used to sign session tokens |
| `NEXT_PUBLIC_APP_URL` | Public base URL, for example `http://localhost:3000` locally |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `SMTP_HOST` | SMTP server host |
| `SMTP_PORT` | SMTP port, commonly `587` or `465` |
| `SMTP_SECURE` | `true` for port `465`, otherwise `false` |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password or app password |
| `SMTP_FROM` | Sender name and address |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz store ID |
| `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz store password |
| `SSLCOMMERZ_SANDBOX` | `true` for sandbox, `false` for live |
| `SEED_ADMIN_PASSWORD` | Seed-only: password for the demo admin account; when unset, seeding skips the admin account |

`SEED_ADMIN_PASSWORD` is only read by `npm run seed`. The app does not need it at runtime.

Test-only variables:

| Variable | Purpose |
| --- | --- |
| `MONGOMS_SYSTEM_BINARY` | Path to a local `mongod` binary for mongodb-memory-server |
| `RUN_DB_TESTS` | Set to `1` to run database tests without a system binary |
| `CI` | Set automatically by CI; also enables database tests |

Do not put real secrets in source files, screenshots, issue reports, or commits.

## Running the tests

```powershell
npm test
```

The test suite uses `mongodb-memory-server`. On Windows, if no MongoDB binary can be downloaded, point it at a local `mongod.exe`:

```powershell
$env:MONGOMS_SYSTEM_BINARY="<path-to-mongod.exe>"
npm test
```

Test areas include:

- Parcel transition table and role/branch guards.
- Concurrent status updates.
- Payment idempotency and tampered callbacks.
- Authorization matrix and IDOR protection.
- Operator branch scoping.
- Dashboard totals.
- Pricing and validation.
- Tracking privacy.

Run a production build check with:

```powershell
npm run build
```

## Demo logins

The demo operator and customer accounts use the password **`secret123`**.

The demo admin account is created only when `SEED_ADMIN_PASSWORD` is set during seeding. Its password is whatever you set there; it is never stored in this README.

| Role | Email | Assignment |
| --- | --- | --- |
| Admin | `admin@handoff.test` | Password from `SEED_ADMIN_PASSWORD` |
| Operator | `operator@handoff.test` | Dhaka Central (`DHK-01`) |
| Operator | `operator.ctg@handoff.test` | Chattogram Hub (`CTG-01`) |
| Customer | `customer@handoff.test` | No branch |

The seed creates 8 branches across the 8 divisions. Rangpur (`RNG-01`) is intentionally inactive.

Demo parcels:

| Tracking ID | Stage | Route | Payment |
| --- | --- | --- | --- |
| `DEMO00000001` | Booked | DHK-01 to DHK-01 | Prepaid, unpaid |
| `DEMO00000002` | Received at origin | DHK-01 to CTG-01 | Prepaid, unpaid |
| `DEMO00000003` | In transit | DHK-01 to CTG-01 | Prepaid, paid |
| `DEMO00000004` | Received at destination | RAJ-01 to DHK-01 | Prepaid, paid |
| `DEMO00000005` | Out for delivery | DHK-01 to CTG-01 | COD |
| `DEMO00000006` | Delivered | DHK-01 to CTG-01 | COD collected |
| `DEMO00000007` | Failed | SYL-01 to DHK-01 | COD, recipient unavailable |
| `DEMO00000008` | Cancelled | KHL-01 to DHK-01 | Prepaid, paid, refund pending |
| `DEMO00000009` | Delivered | DHK-01 to MYM-01 | Prepaid, paid |

> Demo credentials are for local development and portfolio demonstrations only. Do not use them in production. Change or remove demo accounts before a public launch.

## Payments in the SSLCommerz sandbox

Online payments run in the SSLCommerz sandbox by default. Keep:

```dotenv
SSLCOMMERZ_SANDBOX=true
```

SSLCommerz calls back to these routes, so they must be publicly reachable through HTTPS:

```text
/api/payments/sslcommerz/success
/api/payments/sslcommerz/fail
/api/payments/sslcommerz/cancel
/api/payments/sslcommerz/ipn
```

For local callback testing, expose the dev server with a tunnel such as ngrok and set `NEXT_PUBLIC_APP_URL` to the tunnel URL. Restart the dev server after changing it.

Sandbox test card details commonly used by SSLCommerz:

| Field | Value |
| --- | --- |
| Card number (Visa) | `4111 1111 1111 1111` |
| Card number (Mastercard) | `5111 1111 1111 1111` |
| Expiry | Any future date |
| CVV | `111` |
| OTP, if requested | `123456` |

If your SSLCommerz sandbox account shows different test values, use the values shown in that sandbox instead. No real money moves in sandbox mode.

## Problems I solved

### Payment safety

**Problem:** A browser redirect is not proof of payment. A customer can close the tab, replay a callback, or tamper with the amount. Two callbacks can also race.

**Solution:** A payment starts as `pending`. The app only marks it `paid` after server-side validation with SSLCommerz. It compares the transaction ID, amount, currency, and store ID. The payment is claimed with an atomic conditional update, other pending attempts for that parcel are cancelled, and a partial unique index allows only one paid payment per parcel. A paid payment cannot be downgraded by a later failure callback.

**Trade-off:** Callbacks need a public HTTPS URL, so local payment testing needs a tunnel. Validation adds a network round trip to confirmation.

### Immediate lockout with session version

**Problem:** A signed session cookie stays valid even after an account is suspended, deactivated, or has its password reset.

**Solution:** The session token carries a `sessionVersion`. Suspension, deactivation, and password reset increment the value in MongoDB. Every authenticated request reads the user's current status and version, then rejects the session if either no longer matches. The lockout therefore takes effect on the next request, not when the cookie expires.

**Trade-off:** Each authenticated request performs a database read. That cost is deliberate: immediate lockout is more important than saving one small query.

### Atomic status changes

**Problem:** Two operators can press "Deliver" or "Receive" at the same time. Without a guard, both could succeed and create duplicate timeline events.

**Solution:** All transitions live in one transition table with role, branch, current-status, and business-rule guards. The status update is a single conditional `findOneAndUpdate` that includes the expected current status. Exactly one request wins; the other receives a conflict and must refresh. The tracking event is written only after the atomic update succeeds.

**Trade-off:** Clients must handle conflicts by refreshing. There is no distributed lock or queue, which keeps the system simpler for this project.

### Branch scoping

**Problem:** Operators must only see and change parcels connected to their own branch, even if they change a URL or submit a hidden ID.

**Solution:** Authorization is centralized in one policy module. Every operator query includes the operator's branch, and transition and COD actions check the parcel's origin or destination branch on the server. Tests create records in other branches and confirm they are excluded.

**Trade-off:** Queries need explicit branch filters, and new operator features must remember to apply them. The tests make omissions visible.

### Privacy-safe tracking

**Problem:** A tracking ID should not expose the receiver's phone number, address, email, payment details, or staff identities.

**Solution:** Public tracking requires the exact tracking ID and returns a narrow projection: tracking ID, status, booking date, estimated delivery date, origin and destination area, current branch, and movement history. Customer, receiver, payment, and actor fields are never selected for the public response.

**Trade-off:** There is no public parcel list or fuzzy search. Support staff need the exact tracking ID, which is the intended privacy boundary.

## Project structure

```text
app/            App Router pages and route handlers
actions/        Server actions
components/     UI, layout, parcel, and map components
config/         Locations, pricing, and status configuration
lib/            Auth, database, policy, search, and utility modules
models/         Mongoose models
services/       Business logic and database queries
scripts/        Admin creation and demo seed scripts
tests/          Vitest test suites
docs/           Admin guide, operator guide, and deploy checklist
```

## More documentation

- [Admin guide](docs/admin-guide.md)
- [Operator guide](docs/operator-guide.md)
- [Vercel and MongoDB Atlas deploy checklist](docs/deploy-checklist.md)
