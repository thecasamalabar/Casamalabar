# Verification report

Completed: 27 September 2026.

## Executed successfully

| Check | Evidence / scope |
| --- | --- |
| Dependency installation | `npm install` completed with Prisma Client generation; manifest and lockfile agree. Dependencies are included by lockfile, not bundled node_modules. |
| Prisma schema | `prisma validate` passed. |
| Migration deployment | `prisma migrate deploy` applied the checked-in initial migration to a clean embedded PostgreSQL engine through its wire-protocol server. |
| Seed | Created an environment-configured administrator, 6 categories, 12 products and 48 variants. |
| TypeScript | Strict `tsc --noEmit` passed, including tests. |
| Unit tests | 14 tests passed: product/registration validation, image URL restrictions, admin guards, password byte limits, calculations, stock, production mock-payment restriction and safe login return URLs. |
| API/database integration | 17 scenarios passed (18 reported by Node including the parent test). See `tests/integration/store.test.ts`. |
| Production build | `next build` completed successfully, with no build warnings after clearing stale build output. |
| Production runtime | Production storefront, catalogue, product details, sitemap and robots routes returned successfully. Admin APIs denied anonymous access. Login issued HttpOnly/Secure/SameSite=Lax cookies. Test-payment page was unavailable. |
| Standalone runtime | The generated standalone server was started with public/static assets and passed the same production smoke checks. This is the application runtime used by the production Docker stage. |
| Browser workflows | Chromium exercised pack selection, add-to-basket, admin login and product-editor navigation, checkout address entry, explicit test payment and paid order confirmation. |
| Responsive checks | Store home, listing, product page, basket, admin overview and inventory checked at 390px width. No horizontal page overflow after the hero-image fix. Desktop checked at 1440px. |
| JavaScript errors | No unhandled page errors in the completed browser flow. A browser phone-pattern warning was identified and its expression corrected. |
| Dependency security | `npm audit` (including development dependencies) reported 0 vulnerabilities at verification time. |
| Compose/CI files | Parsed successfully as YAML. The lockfile matches dependencies and devDependencies. |
| Secret handling | Filled-in environment files and runtime secrets are excluded from the source ZIP. `.env` and `.env.*` are ignored, except `.env.example`. |

Integration scenarios cover anonymous and cross-origin rejection; admin login; safe image upload and invalid bytes; oversized requests; unsigned webhooks; product/category validation and persistence; guest-cart merge; customer role escalation rejection; admin authorization; order ownership; authoritative totals; checkout idempotency; insufficient stock; repeated payment settlement; refund/restock idempotency; competing stock reservations; expired reservation cleanup; stale inventory edits; immediate session revocation on account disable; deletion protections; logout.

## Environment limits

The workspace could not run a native PostgreSQL service. Database and HTTP integration used **PGlite**, an embedded PostgreSQL engine, with a PostgreSQL wire-protocol adapter. SQL, migrations and application transactions were exercised. Its connection multiplexer differs from native PostgreSQL; the competing-checkout test is **not** a substitute for native PostgreSQL concurrency/load testing. The supplied GitHub workflow targets PostgreSQL 17 but was not executed on GitHub here.

No Docker daemon was available. Dockerfile and Compose files were authored and structurally reviewed; `docker compose up` and a full container image build remain deployment checks. The actual Next standalone server was tested separately.

No Stripe merchant credentials or S3 account were supplied. The local payment simulation and local upload adapter were exercised. Real Stripe Checkout, signed live-provider delivery, cloud image permissions, provider refunds and production webhooks must be tested using the owner's configured accounts before live sales.

The browser checks cover representative screens at 1440px and 390px, not every browser/device or full WCAG conformance. Desktop and mobile screenshots in `docs/previews` were captured using disposable demo/test data.

## Fixes made during verification

- Server-side optimistic stock checks prevent product/inventory edits from overwriting stock changed during checkout.
- Refund processing blocks fulfilment during an unresolved provider refund.
- Guest-cart variants can be changed through an atomic server operation.
- JSON, webhook and multipart uploads have bounded body readers.
- Invalid image bytes are rejected and uploaded images are decoded/re-encoded.
- Expired checkout reservations are reconciled by the maintenance command.
- Mobile hero layout no longer forces a wider-than-screen grid track.
- Phone input pattern and same-origin login return paths were corrected.
- Vulnerable image-processing/tooling dependencies were updated or overridden; final audit was clean.

## Not represented as completed

This is runnable source, not an already deployed live merchant operation. Actual product/pack information, business identity, applicable registrations, policies, delivery service operations, merchant account setup, email/password-recovery requirements, backups and monitoring still require the store owner's decisions/configuration. The source does not invent reviews, certifications or dispatch promises.
