# Deploy checklist: Vercel and MongoDB Atlas

Use this checklist for a production deployment. Do not run the demo seed against the production database.

## 1. MongoDB Atlas

- [ ] Create a MongoDB Atlas account and a project.
- [ ] Create a cluster.
- [ ] Create a database user with a strong password.
- [ ] Add network access for Vercel. `0.0.0.0/0` is the simplest starting point; restrict it later if your setup allows.
- [ ] Create the `handoff` database.
- [ ] Copy the connection string.
- [ ] Confirm the connection string includes the database name and retry settings.
- [ ] Keep the connection string out of source control.

Example shape:

```text
mongodb+srv://<user>:<password>@<cluster>.mongodb.net/handoff?retryWrites=true&w=majority
```

## 2. Production environment variables

Add these in Vercel. Use production values, not local values.

```text
MONGODB_URI
SESSION_SECRET
NEXT_PUBLIC_APP_URL
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
SMTP_HOST
SMTP_PORT
SMTP_SECURE
SMTP_USER
SMTP_PASS
SMTP_FROM
SSLCOMMERZ_STORE_ID
SSLCOMMERZ_STORE_PASSWORD
SSLCOMMERZ_SANDBOX
```

Checklist:

- [ ] `MONGODB_URI` points to Atlas.
- [ ] `SESSION_SECRET` is a fresh random value.
- [ ] `NEXT_PUBLIC_APP_URL` is the final HTTPS domain, with no trailing slash.
- [ ] SMTP values are set if password-reset email should work.
- [ ] Google OAuth values are set if Google sign-in should work.
- [ ] SSLCommerz values match the intended environment.
- [ ] `SSLCOMMERZ_SANDBOX` is `true` for sandbox testing and `false` only for live payments.

Generate a session secret locally:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## 3. Vercel project

- [ ] Create or sign in to a Vercel account.
- [ ] Import the Git repository, or deploy from the dashboard.
- [ ] Use the Next.js framework preset.
- [ ] Install command: `npm ci`.
- [ ] Build command: `npm run build`.
- [ ] Add all production environment variables.
- [ ] Deploy.
- [ ] Open the deployment URL and check the landing page.
- [ ] Confirm the custom domain and HTTPS certificate.

## 4. Google OAuth

If Google sign-in is enabled:

- [ ] Add the production origin under authorized JavaScript origins.
- [ ] Add the production redirect URI: `https://<domain>/api/auth/google/callback`.
- [ ] Keep the local redirect URI for development.
- [ ] Add test users while the consent screen is in testing mode.

## 5. SSLCommerz

- [ ] Confirm the store ID and password belong to the intended sandbox or live account.
- [ ] Confirm `NEXT_PUBLIC_APP_URL` is publicly reachable over HTTPS.
- [ ] Confirm SSLCommerz can call the success, fail, cancel, and IPN routes.
- [ ] Make a sandbox payment with a sandbox test card.
- [ ] Confirm the payment becomes paid only after server-side validation.
- [ ] Confirm a repeated callback does not create a second paid payment.
- [ ] Switch to live credentials only after sandbox testing passes.

Callback paths:

```text
/api/payments/sslcommerz/success
/api/payments/sslcommerz/fail
/api/payments/sslcommerz/cancel
/api/payments/sslcommerz/ipn
```

## 6. SMTP

- [ ] Set the SMTP host, port, secure flag, username, password, and sender.
- [ ] Use `SMTP_SECURE=true` for port `465`; use `false` for port `587`.
- [ ] Send a password-reset email from production.
- [ ] Check the sender domain and spam reputation.
- [ ] Confirm development fallback links are not expected in production.

## 7. Data and indexes

- [ ] Create the first production administrator with `npm run admin:create`.
- [ ] Do not run `npm run seed` on production.
- [ ] Confirm unique indexes exist for user email, branch code, parcel tracking ID, and payment transaction ID.
- [ ] Confirm the partial unique index for one paid payment per parcel exists.
- [ ] Confirm indexes for parcel, payment, COD, and tracking queries are present.
- [ ] Import only real production data.

## 8. Build and test gate

Run before deploying:

```powershell
npm test
npm run build
```

Checklist:

- [ ] Tests pass.
- [ ] Production build passes.
- [ ] No secrets are present in the repository.
- [ ] `.env.local` is not committed.
- [ ] Demo accounts and demo data are not present in production.

## 9. Post-deploy smoke test

- [ ] Landing page loads over HTTPS.
- [ ] Public tracking works with a real tracking ID.
- [ ] Customer can sign up and sign in.
- [ ] Customer can book a parcel.
- [ ] Prepaid payment completes in the intended SSLCommerz environment.
- [ ] Operator can receive, dispatch, deliver, fail, and retry.
- [ ] COD cash can be recorded and appears in admin monitoring.
- [ ] Admin can search parcels and inspect a timeline.
- [ ] Suspended user sessions are rejected on the next request.
- [ ] Password reset email arrives.
- [ ] Public tracking does not expose phone numbers, addresses, emails, payment details, or staff identities.

## 10. Operations

- [ ] Enable Atlas backups.
- [ ] Set up uptime monitoring for the landing page and login.
- [ ] Review Vercel function logs after the first traffic.
- [ ] Document who can access the Atlas project and Vercel project.
- [ ] Rotate secrets if a credential is exposed.
- [ ] Keep dependencies updated and re-run tests after upgrades.
