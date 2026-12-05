# Handoff — Phase 1 Plan

Online courier management platform for Bangla Express Courier Ltd.
Next.js App Router (JavaScript) · MongoDB Atlas + Mongoose · Tailwind CSS · Zod · Leaflet/OSM · SSLCommerz sandbox · Vercel.

---

## 1. Architecture decisions

| Decision | Choice | Why |
| --- | --- | --- |
| Language | JavaScript, no TypeScript | Per brief |
| Rendering | Server Components by default, Client Components only for interactive widgets (forms, map, filters) | Keeps secrets and DB access server-side |
| Mutations | Server Actions in a thin `actions/` layer; Route Handlers only for OAuth + payment callbacks | Fewer public endpoints, less IDOR surface |
| Business logic | `services/` only; actions/route handlers validate input then call a service | Per brief, testable |
| DB access | Cached Mongoose connection (`globalThis._mongoose`) | Vercel serverless connection reuse |
| Auth | Custom email/password + Google OAuth 2.0, JWT (`jose`) in `httpOnly` cookie | No NextAuth dependency; full control of DB status checks |
| Session | JWT holds `sub`, `role`, `sessionVersion`; **user is re-read from DB on every request** | Suspension/deactivation takes effect immediately |
| Route protection | `middleware.js` does a cheap JWT check for redirects; layouts/actions/services do the real DB-backed role + ownership checks | Edge middleware cannot use Mongoose |
| Authorization | One `lib/policy.js` with `can(user, action, resource)` + `scopeFor(user)` | Per brief, centralized |
| Payments | Server-initiated SSLCommerz session, confirmation only via validation API, idempotent | Per brief |
| Money | Integer BDT (no floats), amounts computed server-side only | Prevents tampering |
| Tests | Vitest + `mongodb-memory-server` (replica set, so transactions work) | Required test suites |
| Styling | Tailwind theme tokens from the brief + CSS variables; Plus Jakarta Sans via `next/font` | Exact palette, no drift |
| Icons | `lucide-react`, 18/20px, stroke 1.75 | Consistency |

No TypeScript, no comments in code, no ORM/query builder beyond Mongoose, no state library (React state + URL search params).

---

## 2. Folder structure

```text
handoff/
├─ app/
│  ├─ layout.js                      root: fonts, globals, metadata
│  ├─ globals.css                    design tokens, focus rings, base styles
│  ├─ not-found.js
│  ├─ error.js
│  │
│  ├─ (public)/
│  │  ├─ layout.js                   dark navbar + footer
│  │  ├─ page.js                     landing: hero, tracking box, calculator, coverage, how it works
│  │  ├─ track/page.js               tracking search / result
│  │  ├─ track/[trackingId]/page.js  public tracking (privacy-filtered)
│  │  └─ branches/page.js            coverage list + Leaflet branch map
│  │
│  ├─ (auth)/
│  │  ├─ layout.js                   centered card shell
│  │  ├─ login/page.js
│  │  ├─ signup/page.js
│  │  ├─ forgot-password/page.js
│  │  └─ reset-password/[token]/page.js
│  │
│  ├─ (customer)/dashboard/
│  │  ├─ layout.js                   role=customer, dark sidebar
│  │  ├─ page.js                     overview + recent parcels
│  │  ├─ parcels/page.js             search, status filter, pagination
│  │  ├─ parcels/new/page.js         booking form + live charge
│  │  ├─ parcels/[id]/page.js        detail, timeline, pay/cancel actions
│  │  ├─ payments/page.js            payment history
│  │  └─ profile/page.js             name, phone, picture
│  │
│  ├─ (operator)/operator/
│  │  ├─ layout.js                   role=operator, branch-scoped
│  │  ├─ page.js                     branch counts + quick views
│  │  └─ parcels/
│  │     ├─ page.js                  tabs: at branch / incoming / booked here / destined here
│  │     └─ [id]/page.js             workflow actions + COD form
│  │
│  ├─ (admin)/admin/
│  │  ├─ layout.js                   role=admin
│  │  ├─ page.js                     totals dashboard
│  │  ├─ branches/page.js            add/edit/activate
│  │  ├─ operators/page.js           create, assign branch, suspend/reactivate
│  │  ├─ users/page.js               search, role/status filter, suspend/deactivate/reactivate
│  │  ├─ parcels/
│  │  │  ├─ page.js                  all parcels + filters
│  │  │  └─ [id]/page.js             detail + admin cancel
│  │  ├─ payments/page.js            all online payments + outcomes
│  │  └─ cod/page.js                 all COD collections
│  │
│  └─ api/
│     ├─ auth/google/route.js
│     ├─ auth/google/callback/route.js
│     └─ payments/sslcommerz/
│        ├─ ipn/route.js
│        ├─ success/route.js
│        ├─ fail/route.js
│        └─ cancel/route.js
│
├─ actions/                          "use server" — validate, authorize, call service
│  ├─ auth.js  profile.js  parcels.js  operator.js  admin.js  payments.js
│
├─ components/
│  ├─ ui/          Button, Input, Select, Textarea, Card, Badge, Table, Pagination,
│  │               Modal, ConfirmDialog, EmptyState, Skeleton, Toast, FieldError
│  ├─ layout/      PublicNav, Footer, Sidebar, Topbar, StatCard, RoleShell
│  ├─ parcels/     ParcelTable, ParcelFilters, StatusBadge, TrackingTimeline,
│  │               ParcelForm, ChargeSummary, ParcelActions, CodForm
│  ├─ admin/       BranchForm, OperatorForm, UserTable, PaymentTable, CodTable
│  └─ map/         BranchMap (client, dynamic import, ssr:false)
│
├─ lib/
│  ├─ db.js  env.js  errors.js  pagination.js  tracking-id.js  rate-limit.js  http.js
│  ├─ auth/        session.js, password.js, google.js, current-user.js, reset-token.js
│  ├─ policy.js    can(), authorize(), scopeFor(), requireRole()
│  └─ validators/  auth.js, parcel.js, branch.js, operator.js, user.js, payment.js
│
├─ services/
│  ├─ auth-service.js
│  ├─ user-service.js
│  ├─ branch-service.js
│  ├─ parcel-service.js
│  ├─ parcel-transitions.js          ← the state machine (single module)
│  ├─ tracking-service.js
│  ├─ payment-service.js
│  ├─ cod-service.js
│  ├─ dashboard-service.js
│  └─ audit-service.js
│
├─ models/
│  ├─ User.js  Branch.js  Parcel.js  TrackingEvent.js
│  ├─ Payment.js  CodCollection.js  PasswordResetToken.js  AuditLog.js
│
├─ config/
│  ├─ pricing.js                    60 / 120 / +20 per kg, all tunable
│  ├─ statuses.js                   statuses, labels, badge classes, failure reasons
│  ├─ locations.js                  8 divisions, 64 districts
│  └─ constants.js                  ETA days, limits, page size
│
├─ tests/
│  ├─ transitions.test.js
│  ├─ payment-idempotency.test.js
│  ├─ concurrency.test.js
│  ├─ authorization-matrix.test.js
│  └─ helpers/db.js, factories.js
│
├─ scripts/seed.js
├─ middleware.js
├─ next.config.js  tailwind.config.js  postcss.config.js  jsconfig.json
├─ vitest.config.js  .env.example  README.md
```

Route → role map:

| Prefix | Roles |
| --- | --- |
| `/`, `/track`, `/branches`, `/login`, `/signup`, `/forgot-password`, `/reset-password` | public |
| `/dashboard/**` | customer |
| `/operator/**` | operator |
| `/admin/**` | admin |

Any other role hitting a prefix is redirected to their own home. All checks repeated server-side.

---

## 3. Data models

### User
| Field | Type / rules |
| --- | --- |
| name | string, 2–80 |
| email | string, lowercase, **unique** |
| passwordHash | string, `select:false`, null for Google-only |
| googleId | string, sparse **unique** |
| role | `customer` \| `operator` \| `admin` |
| status | `active` \| `suspended` \| `deactivated` |
| phone | string, optional (BD format) |
| picture | string URL, optional |
| branch | ObjectId → Branch, required iff operator, null otherwise |
| sessionVersion | number, bumped on password reset / forced logout |
| createdAt / updatedAt | dates |

Indexes: `email` unique, `googleId` sparse unique, `{role,status}`, `branch`.

### Branch
| Field | Type / rules |
| --- | --- |
| name | string |
| code | string, uppercase, **unique** |
| division | enum of 8 |
| district | enum of 64 |
| address | string |
| phone | string |
| location | `{ lat, lng }` (Leaflet marker) |
| isActive | boolean, default true |

Indexes: `code` unique, `{division,district}`, `isActive`.

### Parcel
| Field | Type / rules |
| --- | --- |
| trackingId | string, **unique**, `BEC-XXXXXXXX` (random + retry on duplicate key) |
| customer | ObjectId → User |
| createdBy | ObjectId → User |
| originBranch / destinationBranch | ObjectId → Branch (both active at booking) |
| currentBranch | ObjectId → Branch, null while in transit |
| receiver | `{ name, phone, address }` |
| weightKg | number, 0.1–50 |
| paymentMethod | `prepaid` \| `cod` |
| paymentStatus | `unpaid` \| `paid` \| `na` (COD) |
| productAmount | integer BDT, COD only, default 0 |
| charge | `{ base, billableKg, extraKg, extraCharge, total }` snapshot |
| status | one of the 8 statuses |
| estimatedDeliveryDate | date |
| failure | `{ reason, note }` nullable |
| cod | `{ amountDue, collected, collectedAt, collectedBy }` |
| refundPending | boolean (paid + cancelled; visibility only, refunds out of scope) |
| deliveredAt / cancelledAt / cancelledBy | |
| createdAt / updatedAt | |

Indexes: `trackingId` unique, `{customer,createdAt}`, `{originBranch,status}`, `{destinationBranch,status}`, `{currentBranch,status}`, `{status,createdAt}`, `{paymentStatus}`.

### TrackingEvent (append-only)
`parcel`, `status`, `branch` (nullable), `actor` (nullable), `actorRole`, `note`, `at`.
Index `{parcel:1, at:1}`.
Schema hooks reject `updateOne`, `updateMany`, `findOneAndUpdate`, `deleteOne`, `deleteMany`, `replaceOne`. No update/delete API is ever exposed. Created only inside the transition executor.

### Payment
`parcel`, `customer`, `amount`, `currency` (`BDT`), `provider` (`sslcommerz`), `tranId` **unique**, `status` (`pending`\|`paid`\|`failed`\|`cancelled`), `valId`, `bankTranId`, `cardType`, `failureReason`, `rawInit`, `rawValidation`, `paidAt`, timestamps.
Indexes: `tranId` unique, `{parcel,status}`, `{status,createdAt}`, **partial unique `{parcel:1}` where `status:'paid'`** (one paid payment per parcel).

### CodCollection
`parcel`, `branch`, `operator`, `amountDue`, `amountCollected`, `at`.
Indexes: `{parcel:1}`, `{branch:1, at:-1}`.

### PasswordResetToken
`user`, `tokenHash` unique, `expiresAt` (TTL index, 30 min), `usedAt`.

### AuditLog
`actor`, `action`, `targetType`, `targetId`, `meta`, `at`. Index `{createdAt:-1}`, `{targetType,targetId}`. Records admin/operator actions (status changes, branch edits, suspensions).

---

## 4. Parcel state machine

Statuses: `booked`, `received_at_origin`, `in_transit`, `received_at_destination`, `out_for_delivery`, `delivered`, `failed`, `cancelled`.

One transition table in `services/parcel-transitions.js`:

| # | From | Action | To | Allowed actors | Branch guard | Extra guards |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | booked | receive_at_origin | received_at_origin | operator, admin | actor.branch = origin | — |
| 2 | booked | cancel | cancelled | customer | — | actor owns parcel; only before origin receives |
| 3 | booked | admin_cancel | cancelled | admin | — | — |
| 4 | received_at_origin | dispatch | in_transit | operator, admin | actor.branch = origin | origin ≠ destination |
| 5 | received_at_origin | dispatch_local | out_for_delivery | operator, admin | actor.branch = origin | origin = destination only |
| 6 | received_at_origin | admin_cancel | cancelled | admin | — | — |
| 7 | in_transit | receive_incoming | received_at_destination | operator, admin | actor.branch = destination | — |
| 8 | in_transit | admin_cancel | cancelled | admin | — | — |
| 9 | received_at_destination | send_out_for_delivery | out_for_delivery | operator, admin | actor.branch = destination | — |
| 10 | received_at_destination | admin_cancel | cancelled | admin | — | — |
| 11 | out_for_delivery | deliver | delivered | operator, admin | actor.branch = destination | prepaid: paymentStatus=paid; COD: cash recorded and ≥ due |
| 12 | out_for_delivery | fail | failed | operator, admin | actor.branch = destination | reason ∈ {recipient_unavailable, wrong_address, recipient_refused, phone_unreachable, other}; note required for `other` |
| 13 | out_for_delivery | admin_cancel | cancelled | admin | — | — |
| 14 | failed | retry | out_for_delivery | operator, admin | actor.branch = destination | — |
| 15 | failed | admin_cancel | cancelled | admin | — | — |

Terminal states `delivered` and `cancelled` accept **no** transitions. Every other combination is rejected with `409 Conflict` / `403 Forbidden`.

Execution contract:
1. Load parcel, resolve actor (DB-fresh) and their branch.
2. Find matching row by `(status, action)`; check role, branch, guards.
3. Atomic conditional update: `findOneAndUpdate({ _id, status: expectedFrom }, { $set: { status: to, currentBranch, failure, ... } }, { new: true })`. Null result → another request won → `409`.
4. Insert tracking event (same transaction on Atlas replica set).
5. Side effects in the same service: COD collection record, `deliveredAt`, audit log, `refundPending` on paid+cancelled.

`currentBranch` movement: origin at booking → origin on receive → `null` on dispatch → destination on receive incoming / out for delivery / delivered / failed; unchanged on cancel.

Same-branch parcels: rows 1 → 5 → 11 (receive, then straight out for delivery, then deliver).

---

## 5. Authorization & security

- `lib/policy.js` exports `can(user, action, resource)`, `authorize()` (throws `AppError`), `requireRole()`, and `scopeFor(user)` (Mongo filter). Actions: `parcel:create|read|list|cancel|transition`, `payment:initiate|read`, `branch:manage|read`, `operator:manage`, `user:manage`, `profile:update`, `dashboard:read`.
- Every service call receives the actor; ownership checks are part of the query (`customer: actor.id`, operators: `{ $or: [{originBranch}, {destinationBranch}] }`). No route trusts an ID alone.
- `getCurrentUser()` verifies the JWT, loads the user **from DB**, rejects non-`active`, returns `null` otherwise. Layouts redirect; actions throw 401.
- Suspended/deactivated users are blocked on their next request, cookie or not.
- Middleware only checks JWT signature/expiry for `/dashboard`, `/operator`, `/admin` and redirects to `/login`.
- Passwords: `bcryptjs`, cost 12. Login errors are generic.
- Rate limit auth routes: in-memory fixed window (5 attempts / 15 min per IP+email). Trade-off documented: serverless instances don't share memory; Redis/Upstash is the production upgrade.
- Cookies: `httpOnly`, `secure` in production, `sameSite=lax`, 7-day expiry. Server Actions + same-site cookie cover CSRF; payment callbacks are POST and verified by signature/validation.
- Google OAuth: signed `state` cookie, code exchange server-side, link by verified email or create a **customer** only. Never auto-create staff.
- Password reset: random 32-byte token, only SHA-256 hash stored, 30-min single use, `sessionVersion` bump invalidates old sessions. Email delivery is out of scope → link is logged and shown in dev.
- Headers in `next.config.js`: CSP (Leaflet tiles + SSLCommerz redirect allowed), `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS in production.
- Secrets only in env: `MONGODB_URI`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `NEXT_PUBLIC_APP_URL`, `SSLCOMMERZ_STORE_ID/PASSWORD`, `SSLCOMMERZ_SANDBOX`.
- All lists server-paginated (page size 10/20/50) with sorted, indexed queries.

---

## 6. Payment flow (SSLCommerz)

1. Booking stores `paymentMethod=prepaid`, `paymentStatus=unpaid`. "Pay now" and "Finish payment" both call `paymentService.initiate(parcelId, actor)`.
2. Service checks: owner, not cancelled, `unpaid`, amount computed from stored `charge.total` (never client input). Creates a `pending` Payment with a fresh `tranId`, calls SSLCommerz init, stores raw response, returns gateway URL.
3. Success/fail/cancel return pages and IPN all call one `handleCallback`. It:
   - finds payment by `tranId`; unknown → 200, do nothing;
   - already `paid` → 200 no-op (replay-safe);
   - calls the SSLCommerz **validation API** with `val_id`;
   - verifies `status` VALID/VALIDATED, `amount` equals stored amount, `currency=BDT`, `tran_id` and store match;
   - atomically flips `pending → paid` and parcel `unpaid → paid` (only if parcel not cancelled), writes audit log.
4. Failure/cancel callbacks mark `pending → failed/cancelled` but can never downgrade `paid`.
5. Return page renders DB state, not query params.
6. One paid payment per parcel is enforced by the partial unique index; a paid parcel can never be charged again.

---

## 7. Pricing config

`config/pricing.js`:

```js
export const PRICING = {
  currency: "BDT",
  dhakaToDhakaBase: 60,
  otherBase: 120,
  baseWeightKg: 1,
  extraPerKg: 20,
};
```

`calculateCharge(originBranch, destinationBranch, weightKg)`:
`billableKg = max(1, ceil(weightKg))`; base = 60 when both branches are in **Dhaka district**, else 120; total = base + (billableKg − 1) × 20.
COD due = `charge.total + productAmount`.
ETA: +1 day same district, +2 days otherwise (config constants).

---

## 8. Testing plan

| Suite | Covers |
| --- | --- |
| `transitions.test.js` | Every row of the table; every invalid from/action/role/branch combo; same-branch shortcut; terminal-state freeze; failure reason required; COD/prepaid delivery guards |
| `payment-idempotency.test.js` | Replayed callback changes nothing; altered amount/currency/tran_id rejected; unknown tran_id ignored; fail callback cannot downgrade paid; second paid payment for one parcel blocked |
| `concurrency.test.js` | Two simultaneous `deliver` (and `receive`) calls → exactly one success, one 409, one tracking event; uses replica-set memory server |
| `authorization-matrix.test.js` | Endpoint/action registry × role matrix (visitor, customer, operator, admin); operator cross-branch access denied; customer accessing another customer's parcel denied; suspended user denied |
| `seed.test.js` | Seed is idempotent; demo admin, operator and customer exist with the expected roles, statuses and branch assignment after two runs |

Run with `npm test`. A `seed` script provides deterministic demo data for manual checks.

---

## 9. Phase roadmap

| Phase | Deliverable |
| --- | --- |
| 1 | This plan: structure, models, state machine (no code) |
| 2 | Mongo connection, tokens/theme shell, auth (signup/login/logout/Google), session, middleware, policy, profile, password reset (Nodemailer + dev fallback) |
| 3 | Admin: branches (add/edit/activate), operators (create/assign/suspend), users (search/filter/suspend/reactivate) |
| 4 | Fee calculator, booking, my parcels (search/filter/pagination), cancel rules, charge snapshot |
| 5 | SSLCommerz initiate + callbacks + validation + idempotency; pay-again flow |
| 6 | Operator dashboard, branch-scoped lists, full transition workflow, fail/retry, COD recording |
| 7 | Public tracking with privacy filter, landing page, coverage + Leaflet branch map |
| 8 | Admin/customer/operator dashboards, payments and COD monitoring |
| 9 | Seed data, README (setup, demo logins, "Problems I solved"), test docs, deploy notes |

### Phase 9 seed requirements

`scripts/seed.js` (run with `npm run seed`) must be idempotent and seed at least:

| Role | Email | Password | Assignment |
| --- | --- | --- | --- |
| Admin | `admin@handoff.test` | `secret123` | — |
| Operator | `operator@handoff.test` | `secret123` | Dhaka Central (`DHK-01`) |
| Customer | `customer@handoff.test` | `secret123` | — |

The script also creates the demo branch network, one operator per branch, and parcels in every lifecycle stage. Re-running it must upsert by email and branch code, never duplicate records, and reset demo passwords/status so the README logins always work. Demo credentials are for local/demo use only and must be documented in the README alongside a production warning.

---

## 10. Assumptions to confirm

1. "Dhaka to Dhaka" means **both branches in Dhaka district** (not the whole division).
2. Weight range 0.1–50 kg; billable weight = `ceil(weight)`, minimum 1.
3. Admin may cancel any non-terminal parcel; a paid-then-cancelled parcel is flagged `refundPending` for admin visibility, but **no refund flow** (out of scope).
4. Password reset emails use Nodemailer with SMTP settings from environment variables; when SMTP is not configured, the reset link is logged in development.
5. ETA = booking date + 1 day (same district) or + 2 days (otherwise), configurable.
6. Operators belong to exactly one branch and are created only by Admin; customers can only self-signup.
7. COD product amount is optional (default 0); cash due = delivery charge + product amount.
8. Public tracking requires the exact tracking ID; no listing or enumeration.
9. English only, BDT only, single currency.
