# AXENTRALAB

Production-oriented Next.js marketplace for trading software.

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure it.
3. Create a PostgreSQL database and set `DATABASE_URL`.
4. Generate Prisma Client and apply the checked-in migrations:
   ```bash
   npm run db:generate
   npm run db:deploy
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

- Set `AUTH_SECRET` to at least 32 random bytes and `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin.
- Connect PostgreSQL with `DATABASE_URL`. Production Vercel builds run `prisma migrate deploy` before `next build`; preview builds do not run migrations.
- Configure Stripe with `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Register `https://<site>/api/webhooks/stripe` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.async_payment_failed`.
- Configure PayPal credentials, set `PAYPAL_ENVIRONMENT` to `sandbox` or `live`, and register `https://<site>/api/webhooks/paypal`; store the resulting webhook ID in `PAYPAL_WEBHOOK_ID`.
- Configure private object storage for images and product files. Cloudflare R2 is supported through its S3-compatible API; use a private Standard bucket, an Object Read & Write token scoped to that bucket, `S3_REGION=auto`, and `S3_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com`. Add the bucket name and token credentials as Vercel Production environment variables. The R2 free tier currently includes 10 GB-month storage, 1 million Class A requests, 10 million Class B requests, and free egress; usage beyond included quotas may be billed. Check [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/) before enabling billing. Product file uploads are limited to 4 MB each by the current serverless upload route.
- Configure `MT5_GATEWAY_URL` and `MT5_GATEWAY_SECRET` for a dedicated MetaTrader 5 terminal infrastructure service. The gateway must implement signed `POST /v1/connections/verify` and `POST /v1/connections/disconnect` endpoints. Customer trading passwords are encrypted in PostgreSQL and are sent only to the gateway over the server-side HTTPS boundary.
- The product image uploader accepts JPEG, PNG and WebP files up to 5 MB and stores them in the configured private bucket.
- The first administrator must be promoted from the command line; public registration always creates a customer account.
- Open `/admin` for database-backed administration. Product management supports listing CRUD, publishing, images and versioned files; Categories, Customers, Licenses, Downloads, Coupons, Reviews, Support and Audit Logs have dedicated management screens. Orders and Payments are currently operational read-only views; refunds must be performed in the payment provider because provider refund adapters are not implemented.
- The admin Settings page reports whether required runtime integrations are configured without displaying secret values. Configure missing credentials in the hosting provider's environment settings, not in the admin UI.
- Create new products as drafts, upload a valid downloadable file or version, then publish. The admin API blocks publishing listings without a downloadable asset.
- A separate `LICENSE_ENCRYPTION_KEY` is recommended for encrypting issued license keys and stored MT5 passwords. If omitted, `AUTH_SECRET` is used; rotating the active encryption key without re-encrypting existing encrypted data makes it unreadable.
- Set `RESEND_API_KEY` and a verified `EMAIL_FROM` address for password recovery, email verification, and payment receipts. Receipt delivery is best-effort after order fulfillment; notification records remain in the customer account.
- Binance Pay and Payoneer environment placeholders are reserved only. Those providers are disabled until merchant API access and dedicated adapters are implemented.
- Customer checkout requires a signed-in account. Coupons are stored and validated server-side; admins can manage them through `/api/admin/coupons`.
- Do not connect a production database to Vercel Preview deployments. Never expose payment, database, storage or license secrets to browser code.

## Commands

- `npm run lint` - lint TypeScript and React
- `npm test` - run checkout pricing and product publication unit tests
- `npm run build` - create the production build
- `npm start` - start the production server
- `npm run db:generate` - generate Prisma Client
- `npm run db:migrate` - create/apply a development migration
- `npm run db:deploy` - apply migrations in production
- `npm run db:studio` - open Prisma Studio
- `npm run vercel-build` - apply production migrations on Vercel, then build

## Health and metadata

- Health: `/api/health`
- Sitemap: `/sitemap.xml`
- Robots: `/robots.txt`
- Stripe webhook: `/api/webhooks/stripe`
- PayPal webhook: `/api/webhooks/paypal`
- License verification: `POST /api/licenses/verify`

## Important production boundary

An empty database has no catalog products or administrator. Register an account, promote the first administrator, upload real product files, and publish listings before accepting live orders. Payment fulfillment occurs only after server-side provider verification; products without a private downloadable file cannot be downloaded. Real Stripe, PayPal, email and storage credentials must be configured before production commerce is enabled.
