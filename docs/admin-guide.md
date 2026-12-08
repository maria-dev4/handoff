# Admin guide

This guide is for the administrator account. Admins can see the whole network, manage branches and people, and cancel parcels when the rules allow.

## Sign in

Use the admin email and password. After sign-in you land on `/admin`.

## Overview

The overview shows:

- Customers, operators, and branches.
- Total parcels.
- Parcels in transit.
- Delivered and failed parcels.
- Prepaid revenue from validated online payments.
- Pending prepaid bookings.
- COD cash collected on delivered parcels.

Totals are calculated in MongoDB, so the page does not load every parcel into the application.

## Parcel oversight

Open **Parcels** in the sidebar.

- Search by tracking ID, receiver name, receiver phone, or receiver address.
- Filter by parcel status.
- Filter by prepaid or cash on delivery.
- Use pagination for large result sets.
- Open **Inspect** to see the route, tracking timeline, receiver, customer, charge snapshot, COD status, and current branch.

### Cancel a parcel

Admins can cancel a parcel that is not delivered and not already cancelled.

- A paid parcel is marked as refund pending when cancelled.
- There is no automatic refund flow. Refunds are handled outside the app.
- Delivered and cancelled parcels are terminal and cannot change again.

## Payment monitoring

Open **Payments** in the sidebar.

The online payments tab shows every payment attempt and its outcome:

- Pending.
- Paid.
- Failed.
- Cancelled.

The COD tab shows cash collected on delivered cash-on-delivery parcels, including the destination branch, collecting operator, amount due, and amount collected.

Use the search and outcome filters to find a transaction or tracking ID.

## Branches

Open **Branches** to:

- Create a branch.
- Edit its name, code, division, district, address, phone, and map location.
- Activate or deactivate it.

Only active branches can be used for new bookings and operator assignment. Deactivating a branch does not delete its history.

## Operators

Open **Operators** to:

- Create an operator account.
- Assign exactly one active branch.
- Change the assigned branch.
- Suspend or reactivate the account.

Operators only see parcels connected to their branch. If an operator is suspended, the current session becomes invalid on the next request.

## Users

Open **Users** to:

- Search by name, email, or phone.
- Filter by role and status.
- Suspend, deactivate, or reactivate customer and operator accounts.

Administrator accounts are protected from this screen.

## Demo data

`npm run seed` resets only the demo records: demo accounts, demo branches, `DEMO*` parcels, their payments, COD rows, and tracking events. It does not delete real parcels.

Do not run the demo seed against a production database.

## Quick checks

- A branch is missing from booking: confirm it is active.
- An operator cannot log in: confirm the account is active and has an active branch.
- A parcel cannot be delivered: check prepaid payment status, or check that COD cash was recorded for the full amount.
- A payment is pending: confirm the SSLCommerz callback URL is public and `NEXT_PUBLIC_APP_URL` matches the deployed domain.
- A password reset email did not arrive: check SMTP settings. In development, the reset link is printed in the terminal when SMTP is not configured.
