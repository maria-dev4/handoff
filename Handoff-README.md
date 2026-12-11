# Handoff

A full-stack parcel delivery and courier platform. Customers book parcels and pay online or by cash on delivery, branch operators move parcels through the network, admins manage the platform, and anyone can track a parcel with a tracking number.

Built as a portfolio project from a client brief for a fictional courier company, Bangla Express Courier Ltd.

**Live demo:** https://handoff-web-tan.vercel.app

![Home page](docs/home.png)

## Overview

Handoff covers the full life of a parcel: booking, fee calculation, payment, pickup, transit between branches, delivery and public tracking. The app has four kinds of users, each with their own access and screens.

| Role | What they can do |
|---|---|
| Visitor | Track a parcel by tracking number, browse the branch map |
| Customer | Create an account, book and pay for parcels, cancel bookings, follow tracking updates |
| Branch operator | Process parcels at their branch and update delivery status |
| Admin | Manage users, including suspending accounts, and oversee the platform |

## Features

**Booking and payment**
- Parcel booking with pickup and delivery branch selection
- Delivery fee calculated on the server, never trusted from the browser
- Online payment through SSLCommerz (sandbox) and cash on delivery
- Duplicate payment callbacks and tampered callbacks are detected and rejected

**Tracking**
- Public parcel tracking that shows delivery progress without exposing personal details
- Append-only tracking history, so every status change stays on record
- Branch map built with Leaflet

**Access and security**
- Role-based access control for visitors, customers, branch operators and admins
- Suspended users are locked out immediately, even if they still hold a valid session
- Toast notifications for every user action, such as saving a profile, booking, cancelling and paying

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js (full-stack, single repository) |
| Database | MongoDB with Mongoose |
| Styling | Tailwind CSS |
| Maps | Leaflet |
| Payments | SSLCommerz (sandbox) |
| Hosting | Vercel, MongoDB Atlas |

## Design

A calm, modern look built on a charcoal and teal palette.

| Color | Value |
|---|---|
| Charcoal | `#1A1D23` |
| Teal | `#2BB5A3` |
| Light background | `#F3F5F6` |

## Screenshots

| Booking | Payment |
|---|---|
| ![Booking](docs/booking.png) | ![Payment](docs/payment.png) |

| Public tracking | Branch map |
|---|---|
| ![Tracking](docs/tracking.png) | ![Branch map](docs/branch-map.png) |

| Branch operator | Admin |
|---|---|
| ![Branch operator](docs/operator.png) | ![Admin](docs/admin.png) |

## How it works

1. **Booking.** A customer enters parcel details and picks the pickup and delivery branches. The server calculates the fee.
2. **Payment.** The customer pays through SSLCommerz or chooses cash on delivery. Payment results are verified on the server before a booking is marked as paid, and repeated or altered callbacks cannot change the outcome.
3. **Processing.** Branch operators update the parcel status as it is picked up, moved and delivered. Each update is added to the tracking history and never overwritten.
4. **Tracking.** Anyone with a tracking number can see the delivery progress on the public tracking page.

## Getting started

### Prerequisites

- Node.js 18 or newer
- A MongoDB database (a free MongoDB Atlas cluster works)
- An SSLCommerz sandbox account for online payments

### Setup

```
git clone https://github.com/maria-dev4/handoff.git
cd handoff
npm install
```

Create your environment file from the example file in the repository and fill in the values:

```
cp .env.example .env.local
```

The example file lists every variable the app needs, including the database connection, authentication secret, SSLCommerz sandbox credentials and the optional Google sign-in and email settings.

Load the sample data and start the app:

```
npm run seed
npm run dev
```

Open http://localhost:3000.

## Deployment

The app is deployed on Vercel with MongoDB Atlas as the database. Add the same environment variables in the Vercel project settings, allow Vercel to reach your Atlas cluster in Network Access, and point the SSLCommerz callback and IPN addresses to your deployed domain. Redeploy after changing any environment variable.

## Notes

- Online payments run against the SSLCommerz sandbox. No real money is processed.
- The client brief and company in this project are fictional.

## Author

Built by Maria. Connect on LinkedIn: add your profile link here.
