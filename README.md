# GENSIBLE

Online shop for GENSIBLE, oversized streetwear drawn from the coast. It has a storefront, a bag and checkout, order tracking, and an admin panel for products, stock, orders and homepage content.

Built with Next.js, React, Tailwind CSS and Postgres. Cash on Delivery works out of the box. Razorpay payments and Google Sheets order sync switch on once their keys are set.

## Run it

Needs Node.js 20.9 or newer.

```
npm install
```

Copy `.env.example` to `.env.local` and choose `ADMIN_INITIAL_USERNAME` and `ADMIN_INITIAL_PASSWORD`. Then:

```
npm run dev
```

The shop opens at http://localhost:3000 and the admin at http://localhost:3000/admin. With no `DATABASE_URL` set, data is kept on your computer in `.data/`.

## Put it online

[SETUP.md](SETUP.md) covers the database, hosting, Google Sheets, Razorpay and what to check before opening.

## Checks

```
npm test
```

```
npm run build
```

## Folders

| Folder | What is in it |
| --- | --- |
| `app/` | Pages and API routes |
| `components/` | Storefront and admin interface |
| `lib/` | Orders, stock, payments, sign-in and settings |
| `scripts/` | Database setup and admin password reset |
| `integrations/` | Google Apps Script for the order sheet |
| `public/` | Photos and fonts the site uses |
| `assets-src/`, `brand/` | Original photos, logo and image scripts |
| `tests/` | Automated tests |

Never commit `.env.local`, `.data/` or `storage/`. They hold passwords and customer data and are already ignored.
