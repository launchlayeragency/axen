# AXENTRALAB

Production-oriented Next.js marketplace for trading software.

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure it.
3. Create a PostgreSQL database and set `DATABASE_URL`.
4. Generate and migrate the database:
   ```bash
   npm run db:generate
   npm run db:migrate
   ```
5. Register your account, then promote it to the first administrator:
   ```bash
   npm run admin:promote -- admin@example.com
   ```
6. Configure a private S3-compatible bucket for product images and set its credentials in `.env`.
7. Start the development server:
   ```bash
   npm run dev
   ```

The website is available at `http://localhost:3000`.

## Production configuration

- Set `AUTH_SECRET` to at least 32 random bytes.
- Set `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin.
- Configure PostgreSQL with `DATABASE_URL`.
- Configure Stripe and set `STRIPE_WEBHOOK_SECRET` to the endpoint signing secret.
- Configure private object storage for downloadable files.
- The product image uploader accepts JPEG, PNG and WebP files up to 5 MB and stores them in the configured private bucket.
- The first administrator must be promoted from the command line; public registration always creates a customer account.
- Open `/admin/products` to create, edit, publish, unpublish and delete products. Product removal is blocked when purchase/license history exists.
- Never expose Stripe, database, storage or license secrets to browser code.

## Commands

- `npm run lint` - lint TypeScript and React
- `npm run build` - create the production build
- `npm start` - start the production server
- `npm run db:generate` - generate Prisma Client
- `npm run db:migrate` - create/apply a development migration
- `npm run db:deploy` - apply migrations in production
- `npm run db:studio` - open Prisma Studio

## Health and metadata

- Health: `/api/health`
- Sitemap: `/sitemap.xml`
- Robots: `/robots.txt`
- Stripe webhook: `/api/webhooks/stripe`

## Important production boundary

The authentication and database APIs require configured PostgreSQL credentials and secrets. Payment access must be granted only from verified provider webhooks or server-side payment verification. Download links and EA license operations require private object-storage and license-key services before live commercial use.
