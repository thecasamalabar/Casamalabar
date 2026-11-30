# Deployment and operations

## Release checklist

- Use a separate database and separate payment keys for test and production.
- Set a random AUTH_SECRET (32+ characters). Store all environment values using the host's secret manager.
- Configure APP_URL to the actual HTTPS origin before building. Configure the same origin at runtime.
- Migrate the database with `npm run db:migrate`; take a backup before subsequent releases.
- Seed the administrator deliberately. Replace/remove illustrative sample products before live sales.
- Configure Stripe and signed webhooks. Complete a test payment, failure, cancellation, duplicate callback and full refund against the actual Stripe test account.
- Configure persistent local uploads or shared S3 storage. Test upload and retrieval in the deployed environment.
- Put an HTTPS reverse proxy in front of the application. Enable TRUST_PROXY only when the proxy strips/replaces untrusted forwarding headers. With TRUST_PROXY=false, IP-level rate limits are shared across clients.
- Configure a 6 MB request body ceiling (and smaller limits where appropriate), connection timeouts and ordinary request-rate limits at the proxy.
- Schedule `npm run maintenance` every 5–10 minutes. Investigate persistent retries and payment/provider errors.
- Confirm the non-root production container or Node runtime has write access to UPLOAD_DIR.
- Configure database and image backups and verify a restore on a separate database.
- Publish actual legal identity, contact details, policies, applicable registrations and food pack information. Current policy pages are prelaunch drafts.
- Verify the fulfilment team's dispatch/refund process, delivery coverage and actual lead times.
- Decide whether password recovery, verified email, MFA and order email notifications are required. They are not part of this initial implementation.

## Payment operations

Paid callbacks are authoritative; a browser redirect is not proof of payment. The admin interface intentionally avoids an arbitrary “mark paid” control. Never manually modify a payment row to make a provider problem disappear.

Full refunds of CONFIRMED/PROCESSING orders are supported. Fulfilment is blocked while a refund is pending. Retry a pending refund using the same admin operation; the Stripe idempotency key prevents duplicate provider refunds. If the provider reports a persistent pending/failed refund, reconcile with Stripe and the database before shipping anything.

Direct Stripe-dashboard refunds, disputes/chargebacks, partial refunds and post-shipment returns require additional reconciliation/business workflows. Do not assume this application has implemented them. The supplied maintenance command handles expired checkout reservations, not every possible financial exception.

## Scaling and performance

Guest and user baskets, sessions and rate-limit counters are shared in PostgreSQL. All application instances must use the same AUTH_SECRET. Use shared image storage when scaling beyond one persistent server. Database queries paginate results; price sorting currently obtains matching IDs before ordering variant prices and is aimed at a small/medium spice catalogue. For a very large catalogue, add a maintained minimum-price field or dedicated search index.

Do not cache account/admin/API responses in a public CDN. Product data is read dynamically so administrator edits are reflected without rebuilding. Next Image optimizes and caches eligible images. Restrict the public image host to the configured storage/CDN.

## Recovery

Keep credentials out of logs and support exports. Changing AUTH_SECRET invalidates existing sessions and guest basket tokens. Database migrations should be reviewed and backed up. Do not run integration tests, `migrate reset`, or `docker compose down -v` against live data.

If a build reports a Turbopack cache-corruption panic, stop development processes, remove only generated `.next` output and run `npm run build` again. Never delete the Prisma migration history or database as a build fix.
