# Casamalabar

A working Next.js e-commerce application for a Kerala-inspired spice brand. Includes a responsive storefront, PostgreSQL-backed catalogue, guest and account baskets, secure account sessions, checkout, orders, a protected administration panel, inventory, image uploads, SEO, tests and Docker configuration.

**Start with development mode and test payments.** The code runs without a payment account in development. Live sales require PostgreSQL hosting, Stripe credentials, an HTTPS domain, business-specific policies and verified catalogue information. No live payment, courier booking or email delivery service is silently simulated.

## Technology

- Next.js 16.3.5 App Router, React 19.3.0, TypeScript strict mode.
- Tailwind CSS 4 and custom responsive brand styles; Lucide icons.
- PostgreSQL with Prisma 7.10.0 and the PostgreSQL driver adapter.
- Zod validation, bcrypt password hashes, database-backed opaque sessions.
- Stripe Checkout with signed webhooks; explicit development-only test payments.
- Local persistent uploads or S3-compatible storage; Sharp image verification/re-encoding.
- Node test runner, Playwright and a GitHub Actions workflow.

`package-lock.json` records the exact dependency graph. The `deepmerge-ts` and `mysql2` overrides resolve dependency audit advisories in Prisma's tooling dependency tree. See `docs/VERIFICATION.md` for actual test results and limits.

## Requirements

- Node.js 22.12 or newer; Node 22 LTS is used in Docker and CI.
- npm (bundled with Node).
- PostgreSQL 16/17, or Docker Desktop with Compose v2.
- A Stripe account able to accept the intended currency/payment methods for live payments. Only INR and Indian shipping addresses are supported by this implementation.

## Local setup

1. Extract the ZIP and open the `casamalabar` folder in VS Code.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy the environment template:

   ```bash
   cp .env.example .env
   ```

   Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Fill in `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. Keep `APP_URL=http://localhost:3000`, `PAYMENT_PROVIDER=mock` and `STORAGE_PROVIDER=local` for development.

   Generate an authentication secret locally:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Use a unique administrator password of at least 12 characters and at most 72 UTF-8 bytes. There is no default administrator password.

5. Create the database in PostgreSQL. The URL shape is:

   ```text
   postgresql://<user>:<URL-encoded-password>@localhost:5432/<database>
   ```

6. Apply the checked-in migration and seed the sample catalogue:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

7. Start the application:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). Sign in at `/login`, then open `/admin` using the configured administrator account.

For later reproducible installs, use `npm ci`. Prisma Client is generated automatically during installation. No database connection is required just to install dependencies or compile the project.

### Seed behaviour

The seed creates six categories, 12 illustrative spice products, four pack sizes per product and the administrator from environment variables. It preserves existing records; it does **not** overwrite edits or reset the administrator password when run again. It refuses to promote an existing customer whose email matches `ADMIN_EMAIL`.

Seed prices, inventory, origins and product descriptions are **sample data**, not verified business facts. The cinnamon sample is cassia; it is not labelled Ceylon cinnamon. Photographs are illustrative ingredient images. Replace and verify catalogue details before launch. No fake customer testimonials or purchase reviews are included.

For schema development after the initial setup:

```bash
npx prisma migrate dev --name describe_your_change
npm run db:generate
```

Use `prisma migrate deploy` for deployed environments. Do not use `migrate reset` or `db push` against a live store.

## Environment reference

All sensitive settings stay on the server. None use a `NEXT_PUBLIC_` prefix.

| Variable | Purpose / requirement |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL. Required to run the application. Use the provider's TLS parameters for a hosted database. |
| `AUTH_SECRET` | At least 32 characters, randomly generated. HMAC key for session and guest-basket token hashes. Changing it signs users out. |
| `APP_URL` | Exact origin, without a path, e.g. `http://localhost:3000` locally. Used for CSRF origin checks, payment return URLs, metadata and sitemap. HTTPS in production. `localhost` and `127.0.0.1` are different origins. |
| `ADMIN_EMAIL` | Administrator email consumed only by the seed script. |
| `ADMIN_PASSWORD` | Administrator password consumed only when the seed creates the administrator. No default. |
| `PAYMENT_PROVIDER` | `mock` in development, or `stripe`. Mock settlement is forbidden when `NODE_ENV=production`. |
| `STRIPE_SECRET_KEY` | Stripe secret API key when using Stripe. Never put it in browser code. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for this environment's webhook endpoint. |
| `STORAGE_PROVIDER` | `local` or `s3`. |
| `UPLOAD_DIR` | Local image directory. Default `./var/uploads`. Must be writable and persistent. Docker overrides this to `/app/var/uploads`. |
| `STORAGE_ACCESS_KEY` | S3 access key for an account restricted to the selected bucket. |
| `STORAGE_SECRET_KEY` | S3 secret access key. |
| `STORAGE_BUCKET` | S3 bucket name. |
| `STORAGE_REGION` | Storage region. Required in S3 mode. |
| `STORAGE_ENDPOINT` | Optional HTTPS endpoint for an S3-compatible provider. Omit for AWS S3. |
| `STORAGE_PUBLIC_URL` | Public HTTPS base URL for uploaded objects. Configures the approved image host and CSP; set it at build time as well as runtime. |
| `TRUST_PROXY` | Default `false`. Only enable behind a trusted proxy that overwrites incoming `X-Forwarded-For` headers. Otherwise rate limits use a conservative shared IP bucket. |
| `SHIPPING_FEE_PAISE` | Shipping fee in integer paise; default `6000` (₹60). |
| `FREE_SHIPPING_THRESHOLD_PAISE` | Free-shipping threshold after discounts, in paise; default `79900` (₹799). |
| `PROMO_CODE` | Optional single server-configured percentage-off code. Blank disables it. |
| `PROMO_PERCENT` | Integer 0–100. Default 0. Discount is calculated on the server. |
| `POSTGRES_USER` | PostgreSQL username used by Docker Compose. |
| `POSTGRES_PASSWORD` | PostgreSQL password used by Docker Compose. Required, no default. |
| `POSTGRES_DB` | Docker database name; default `casamalabar`. |
| `POSTGRES_PORT` | Optional local database port published by Compose, default 5432. |

`.env`, `.env.local`, other `.env.*` files, keys, uploads and build output are ignored by Git and excluded from Docker's build context. `.env.example` is intentionally included. Never copy a filled-in environment file into the ZIP or a public repository.

## Authentication and permissions

Registration always creates a customer, regardless of submitted role fields. Passwords are bcrypt-hashed with cost 12. Sessions use random 256-bit tokens; only HMAC token hashes are stored in PostgreSQL. Cookies are HttpOnly, SameSite=Lax and Secure in production. Logout deletes the session. Disabling a customer revokes existing sessions.

Every admin API performs its own server-side role and active-account checks. The admin layout also redirects customers. Order queries scope records to the signed-in customer, and checkout uses that customer's database basket. Mutations check the request origin. JSON bodies are bounded to 64 KiB, uploads to 6 MiB of multipart data, and webhook bodies to 1 MiB.

The authentication feature set is registration, login, logout, profile name editing and order history. Password recovery, verified-email registration, MFA and transactional email are not included or faked. Choose and integrate an email service if those are needed for launch.

## Store and administrator workflows

- **Store:** search by product name, description, product/variant SKU or category; filter category, price and availability; sort and paginate; choose packs; add/change/remove basket items; change packs in the basket; sign in; enter delivery address; apply an optional offer; pay and view order history.
- **Products:** create/edit name, URL slug, SKU, descriptions, ingredients, origin, specifications, category, visibility and featured status. Upload up to eight images and manage pack variants. Enter prices in rupees; the server stores integer paise.
- **Categories:** create, edit, enable/disable and delete unused categories; upload a collection image.
- **Orders:** search/filter, inspect shipping details and item snapshots, progress fulfilment, store tracking references, cancel unpaid orders or refund unshipped paid orders.
- **Customers:** search, inspect recent orders, enable/disable accounts. Password hashes and session tokens are never returned by customer-management APIs.
- **Inventory:** filter low stock/out of stock and update available pack counts. Optimistic stock checks prevent a stale admin edit from overwriting stock changed by checkout.

Products that appear in order history cannot be deleted; disable them instead. Removed packs are deactivated so old order references remain valid. Categories must be empty before deletion.

Payment status is not a freely editable text field. A successful payment callback marks an order paid, a verified failure marks it failed, and a successful refund marks it refunded. This prevents an admin dropdown from silently pretending a real payment occurred.

## Checkout, stock and payments

### Order lifecycle

Amounts are recalculated from current database prices. Client-provided totals are ignored. Order items snapshot name, SKU, pack, unit price and quantity. Delivery addresses are stored as order snapshots.

Checkout atomically reserves stock using conditional decrements in a serializable transaction. The browser sends a UUID idempotency key; resubmitting it reuses the same order. Serializable conflicts retry up to three times. Paid callbacks are idempotent. Cancellation, failure and eligible full refunds release inventory once.

Normal fulfilment progresses through `PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED`. Cancellation is allowed before shipping. Paid orders must be refunded before cancellation. Refund processing locks fulfilment until resolved. The admin interface handles full refunds of unshipped orders; partial refunds and returns after shipping need a separate business process.

### Development test payment

Keep `PAYMENT_PROVIDER=mock` and run `npm run dev` (or the default Compose configuration). Checkout displays a test notice and offers explicit successful/failed payment simulation. It never collects card details or moves money. Production mode disables this flow.

### Stripe

1. Set `PAYMENT_PROVIDER=stripe`, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
2. Set `APP_URL` to the exact public HTTPS origin.
3. Configure a Stripe webhook at:

   ```text
   https://<your-domain>/api/payments/webhook
   ```

4. Enable these event types:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.expired`
   - `checkout.session.async_payment_failed`

5. Test with Stripe **test-mode** keys before switching to live credentials. For local forwarding, use the Stripe CLI:

   ```bash
   stripe listen --forward-to localhost:3000/api/payments/webhook
   ```

   Put the CLI's signing secret into your local environment. It differs from a dashboard endpoint secret.

Stripe hosts payment entry, so no publishable key or card form is needed in this app. The return page does not mark an order paid: signed server callbacks do. Reopening payment can also reconcile an already-paid Stripe session.

Hosted sessions expire after approximately one hour. If creating a provider session or saving its ID is interrupted, retrying uses the order's provider idempotency key. A reconciliation path can recover sessions by order metadata. For unknown provider errors, reservations remain until safely reconciled; the application does not release inventory while a payment may still be processing.

Use the admin refund operation for supported refunds. Out-of-band refunds, disputes, chargebacks, partial refunds and post-shipment returns are not automatically reconciled by this webhook implementation. Integrate those workflows before using them operationally.

### Maintenance

Run every 5–10 minutes using your host's scheduler:

```bash
npm run maintenance
```

This reconciles up to 100 expired pending orders per run, releases safe-to-release reservations, and removes expired sessions, old rate-limit buckets and inactive guest baskets. A nonzero exit code signals a reconciliation retry; monitor and investigate persistent failures. The deployment must provide the same database and payment environment variables. On a container host, run the maintenance command from the development/migration image, which includes the TypeScript runner and Prisma tooling:

```bash
docker compose run --rm --no-deps migrate npm run maintenance
```

The minimal standalone production image intentionally does not carry migration/test tooling.

## Image storage

Uploads require an administrator. JPEG, PNG and WebP are limited to 5 MB per file and 24 megapixels when decoded. Sharp decodes and re-encodes to WebP, strips metadata and bounds dimensions to 1800 pixels. Files receive random names; SVG and executable files are not accepted.

- **Local:** persistent `UPLOAD_DIR`; `/api/uploads/<uuid>.webp` serves only validated filenames. Docker provides an `uploads` volume. Local storage is suitable for one server with durable disk, not ephemeral serverless filesystem deployments.
- **S3:** set all storage variables and expose uploaded objects through the configured public HTTPS/CDN URL. The bucket policy/CDN must allow public reading of the intended image objects; upload permission stays private. The app does not change bucket ACLs. Rebuild when changing `STORAGE_PUBLIC_URL` because Next Image's allowlist and response headers are built from it.

Deleting an image from a product removes its reference, not the stored object. Use a reviewed storage lifecycle process for orphan cleanup. Seed images live in `public/images` and work without an external image service. Retain `ATTRIBUTION.md` and the `/credits` page while using these photographs.

## Production build and start

Configure the real `APP_URL` and image host **before** building:

```bash
npm ci
npm run db:migrate
npm run build
npm start
```

Provision/seed the administrator deliberately, once. Do not reseed verified catalogue data over a live catalogue; the included seed preserves existing records but still adds missing sample products.

Use HTTPS in front of the Node server and set `PAYMENT_PROVIDER=stripe`. A build with no payment credentials can compile, but live checkout requires the configured provider. Never run the development server as your public production service.

## Docker

### Development / demonstration

Fill in `.env`, including `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, administrator credentials and `AUTH_SECRET`. `DATABASE_URL` must use the Docker service hostname **`db`**, not `localhost`. Keep the browser origin `APP_URL=http://localhost:3000`.

```bash
docker compose up --build
```

Compose waits for PostgreSQL, applies migrations, seeds the administrator/catalogue and starts the development app. Open [http://localhost:3000](http://localhost:3000). Database and upload volumes persist when containers stop.

```bash
docker compose down
```

Do not add `-v` unless you intend to delete the database and uploaded images.

For local Node development using only the Docker database:

```bash
docker compose up -d db
```

Use `localhost` in `DATABASE_URL` for commands running on your host. Use `db` for commands inside Compose.

### Production container

Set the live HTTPS origin and Stripe environment variables, and use:

```bash
docker compose -f docker-compose.yml -f docker-compose.production.yml up --build -d
```

This switches the application to a non-root standalone production image. The app is published on `127.0.0.1:3000`; configure an HTTPS reverse proxy in front of it. The database is bound to loopback only. Configure automatic database backups, upload backups and the maintenance schedule. Initial migration/seed is separate from the application runtime.

Docker configuration is included and structurally checked. A Docker daemon was unavailable in the build workspace, so a full container build/start was not executed there. The Next.js production server was tested separately; see the verification report.

## Testing

```bash
npm test
npm run typecheck
npx prisma validate
npm run build
npm audit --omit=dev
```

Integration tests require a **dedicated test database**, seeded administrator and a running development server with `PAYMENT_PROVIDER=mock`:

```bash
npm run dev
# in another terminal, with the same .env:
npm run test:integration
```

They create test customers, catalogue records and orders and retain those records for inspection. Never point them at production. Tests cover permissions, ownership isolation, price tampering, cart totals, stock races, duplicate checkout/payment requests, refunds, expired reservations, image validation, account disabling and deletion protections.

Browser tests:

```bash
npx playwright install chromium
npm run test:browser
```

Playwright starts or reuses the development server; the database must already be migrated and seeded. The admin browser test requires `ADMIN_EMAIL` and `ADMIN_PASSWORD`. The included GitHub Actions workflow generates temporary credentials, starts PostgreSQL 17 with Compose, then runs these commands. It was authored but not executed on GitHub in this task.

## Project map

| Location | Responsibility |
| --- | --- |
| `app/` | Store pages, account pages, admin routes, route handlers, SEO and error states |
| `components/` | Reusable storefront and administrator UI |
| `lib/auth.ts`, `lib/http.ts` | Sessions, role checks, origin enforcement, bounded input and rate limiting |
| `lib/orders.ts`, `lib/payments.ts` | Transactional stock/order logic, Stripe/test adapters and reconciliation |
| `lib/catalog.ts`, `lib/cart.ts` | Database-backed search/catalogue and basket ownership/merging |
| `lib/validation.ts`, `lib/money.ts` | Zod validation and integer-paise calculations |
| `lib/storage.ts` | Local/S3 image storage abstraction |
| `prisma/` | Schema, checked-in SQL migration and idempotent sample seed |
| `scripts/` | Maintenance and CI-only temporary environment generation |
| `tests/` | Unit, API/database integration and Playwright tests |
| `docs/` | Verification results, deployment checklist, API map and previews |

## Deployment notes

Deploy on a Node-compatible host with PostgreSQL connectivity (VPS/container platform, or a suitable Next.js hosting platform). Apply migrations as a release step. For serverless/multiple instances, use shared S3 storage and an appropriate PostgreSQL pooler; do not rely on local uploads. Set request size limits at the reverse proxy in addition to application validation. Keep the origin and proxy forwarding configuration consistent.

Business launch work still required: verified catalogue and pack labels, actual business/contact details, applicable food-business information, final shipping/returns/privacy/terms content, delivery operations, provider test transactions, backups and monitoring. The policy pages are clearly marked prelaunch drafts. No shipping SLA, certification or customer testimonial is invented.

See `docs/DEPLOYMENT.md` and `docs/VERIFICATION.md` before enabling real orders.
