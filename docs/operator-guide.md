# Operator guide

This guide is for branch staff. An operator belongs to exactly one branch and only sees parcels connected to that branch.

## Sign in

Use the operator email and password. After sign-in you land on `/operator`.

## Dashboard

The dashboard is limited to your branch. It shows:

- **Received**: parcels received at your branch today.
- **Ready to send**: parcels waiting at your branch.
- **Arriving**: parcels in transit to your branch.
- **Out for delivery**: parcels currently with a rider.
- **Delivered**: parcels completed at your branch.
- **Failed**: parcels waiting for a retry.
- **COD collected**: cash recorded at your branch.

The page also shows today's bookings, today's deliveries, and quick links to the parcel desk.

## Parcel desk

Open **Parcels** in the sidebar. Use the tabs:

- **At my branch**: parcels currently at your branch.
- **Incoming**: parcels in transit to your branch.
- **Booked here**: parcels booked at your branch.
- **Destined here**: parcels delivered by your branch.

Search by tracking ID, receiver name, receiver phone, or address. Open a parcel to see its route, timeline, charge snapshot, and available actions.

## Parcel actions

The available action depends on the current status:

1. **Receive at origin** when a parcel is booked at your branch.
2. **Dispatch to destination** when it needs to travel to another branch.
3. **Send out for delivery** when it is already in its destination district.
4. **Receive incoming parcel** when an in-transit parcel reaches your branch.
5. **Mark delivered** when the receiver has the parcel.
6. **Report failed delivery** when delivery did not happen.
7. **Retry delivery** when a failed parcel should go out again.

If the origin and destination are the same branch, the transfer steps are skipped. Receive the parcel, then send it out for delivery.

## Delivery rules

- A prepaid parcel cannot be delivered until its online payment is marked paid.
- A cash-on-delivery parcel cannot be delivered until the cash collected is recorded and covers the full amount due.
- A failed delivery needs a reason. If you choose **Other**, add a note.
- Delivered and cancelled parcels are final. They cannot be changed again.
- If two people try to update the same parcel at the same time, one update wins and the other asks you to refresh.

## Recording COD cash

For a cash-on-delivery parcel:

1. Open the parcel while it is **Out for delivery**.
2. Record the cash collected.
3. Confirm the amount is at least the amount due.
4. Mark the parcel delivered.

The cash record appears in the admin payment monitoring screen and in your branch COD total.

## Branch scope

You cannot see or change parcels from another branch by editing the URL or submitting a hidden ID. Server-side checks enforce your branch on every list, detail page, transition, and COD action.

## If something looks wrong

- Parcel not in the expected tab: check its current status and current branch.
- Delivery button missing: check prepaid payment status or COD cash collection.
- Action rejected: refresh the parcel and check its latest status.
- Login rejected: ask the admin to confirm your account and branch are active.
