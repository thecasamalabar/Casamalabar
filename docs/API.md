# API map

All JSON mutations require `Content-Type: application/json` and an `Origin` header exactly matching APP_URL. Cookie sessions identify the caller. The signed Stripe webhook is the sole origin-check exception. Errors return `{ "error": "..." }` without stack traces or secrets.

| Endpoint | Methods | Access / behaviour |
| --- | --- | --- |
| `/api/auth/register` | POST | Public, rate-limited; customer-only registration |
| `/api/auth/login` | POST | Public, rate-limited; sets HttpOnly session cookie |
| `/api/auth/logout` | POST | Deletes current session |
| `/api/auth/me` | GET | Current public user profile or null |
| `/api/profile` | PATCH | Signed-in user; updates display name |
| `/api/products` | GET | Public; q/category/min/max/sort/page/available query parameters |
| `/api/categories` | GET | Public, active categories |
| `/api/cart` | GET, PUT, PATCH | Owned guest/user basket; PUT sets absolute quantity (0 removes); PATCH swaps same-product packs |
| `/api/checkout` | POST | Signed-in user; address, optional promo and UUID idempotencyKey |
| `/api/orders` | GET | Current customer's orders, paginated |
| `/api/orders/:id` | GET, POST | Owner only; POST action pay/cancel |
| `/api/payments/mock` | POST | Owner only, development/test provider only; explicit success/failure simulation |
| `/api/payments/webhook` | POST | Stripe signature required; signed raw payload |
| `/api/newsletter` | POST | Public, rate-limited email subscription persistence |
| `/api/uploads/:name` | GET | Validated immutable local WebP file |
| `/api/admin/products` | GET, POST | Admin; paginated search/category filters or product creation |
| `/api/admin/products/:id` | GET, PUT, DELETE | Admin; full editor data; preserves ordered product history |
| `/api/admin/categories` | GET, POST | Admin; list/create |
| `/api/admin/categories/:id` | PUT, DELETE | Admin; edit/delete unused category |
| `/api/admin/orders` | GET | Admin; paginated search/status filters |
| `/api/admin/orders/:id` | GET, PATCH, POST | Admin; inspect, fulfilment update, or full unshipped-order refund |
| `/api/admin/customers` | GET | Admin; paginated search |
| `/api/admin/customers/:id` | GET, PATCH | Admin; profile/orders or active status; no authentication secrets |
| `/api/admin/inventory` | GET, PATCH | Admin; filter stock/search; update with expectedStock concurrency check |
| `/api/admin/upload` | POST multipart | Admin; bounded JPEG/PNG/WebP validation and storage |

Product and category request shapes are defined centrally in `lib/validation.ts`. Monetary API values are integer paise. Existing variants require `expectedStock` on product edits; a stale value returns 409 instead of overwriting a checkout stock change.
