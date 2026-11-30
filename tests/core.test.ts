import test from "node:test";
import assert from "node:assert/strict";
import { calculateTotals, validateStock } from "../lib/money";
import { assertAdmin } from "../lib/errors";
import {
  productSchema,
  registerSchema,
  checkoutSchema,
} from "../lib/validation";
import { paymentProvider } from "../lib/config";
const product = {
  name: "Black pepper",
  slug: "black-pepper",
  sku: "PEPPER",
  categoryId: "category",
  shortDescription: "Bold and aromatic whole pepper.",
  description: "Whole peppercorns for your everyday cooking.",
  ingredients: "Black pepper",
  origin: "Kerala, India",
  specifications: "Store dry.",
  active: true,
  featured: false,
  images: [{ url: "/images/black-pepper.jpg", alt: "Black pepper" }],
  variants: [
    {
      sku: "PEPPER-100",
      label: "100 g",
      weightGrams: 100,
      price: 14900,
      compareAtPrice: null,
      stock: 10,
      active: true,
    },
  ],
};
test("product validation accepts a complete product", () =>
  assert.equal(productSchema.safeParse(product).success, true));
test("rejects negative money, invalid slug, empty imagery and duplicate SKUs", () => {
  for (const bad of [
    { ...product, slug: "../unsafe" },
    { ...product, images: [] },
    { ...product, variants: [{ ...product.variants[0], price: -1 }] },
    { ...product, variants: [product.variants[0], product.variants[0]] },
  ])
    assert.equal(productSchema.safeParse(bad).success, false);
});
test("rejects unapproved image host and SVG uploads in product data", () => {
  assert.equal(
    productSchema.safeParse({
      ...product,
      images: [{ url: "https://internal.example/image.jpg", alt: "x" }],
    }).success,
    false,
  );
  assert.equal(
    productSchema.safeParse({
      ...product,
      images: [{ url: "/api/uploads/not-allowed.svg/../secret", alt: "x" }],
    }).success,
    false,
  );
});
test("discount price must be lower than compare-at price", () =>
  assert.equal(
    productSchema.safeParse({
      ...product,
      variants: [{ ...product.variants[0], compareAtPrice: 100 }],
    }).success,
    false,
  ));
test("registration requires a strong-length password and strips role escalation", () => {
  assert.equal(
    registerSchema.safeParse({
      name: "User",
      email: "user@example.test",
      password: "short",
    }).success,
    false,
  );
  const r = registerSchema.parse({
    name: "User",
    email: "USER@example.test",
    password: "a-long-test-password",
    role: "ADMIN",
  });
  assert.equal(r.email, "user@example.test");
  assert.ok(!("role" in r));
});
test("bcrypt limit is measured in UTF-8 bytes", () =>
  assert.equal(
    registerSchema.safeParse({
      name: "User",
      email: "user@example.test",
      password: "🧡".repeat(30),
    }).success,
    false,
  ));
test("admin authorization rejects guests, customers and disabled administrators", () => {
  assert.throws(() => assertAdmin(null));
  assert.throws(() => assertAdmin({ role: "CUSTOMER", active: true }));
  assert.throws(() => assertAdmin({ role: "ADMIN", active: false }));
  assert.doesNotThrow(() => assertAdmin({ role: "ADMIN", active: true }));
});
test("calculates integer-paise basket totals with shipping", () =>
  assert.deepEqual(
    calculateTotals([
      { price: 14900, quantity: 2 },
      { price: 34900, quantity: 1 },
    ]),
    { subtotal: 64700, discount: 0, shipping: 6000, total: 70700 },
  ));
test("free shipping applies at threshold after discount", () => {
  assert.equal(calculateTotals([{ price: 79900, quantity: 1 }]).shipping, 0);
  assert.deepEqual(
    calculateTotals([{ price: 79900, quantity: 1 }], {
      shipping: 6000,
      freeAbove: 79900,
      discountPercent: 10,
    }),
    { subtotal: 79900, discount: 7990, shipping: 6000, total: 77910 },
  );
});
test("empty cart is zero; invalid quantities and fractional prices are rejected", () => {
  assert.equal(calculateTotals([]).total, 0);
  assert.throws(() => calculateTotals([{ price: 100, quantity: -1 }]));
  assert.throws(() => calculateTotals([{ price: 1.5, quantity: 2 }]));
});
test("validates stock and availability", () => {
  assert.doesNotThrow(() => validateStock(2, 2));
  assert.throws(() => validateStock(1, 2));
  assert.throws(() => validateStock(20, 1, false));
  assert.throws(() => validateStock(20, 0));
});
test("checkout requires valid Indian address and idempotency key", () => {
  assert.equal(
    checkoutSchema.safeParse({ address: {}, idempotencyKey: "not-a-uuid" })
      .success,
    false,
  );
});
test("production cannot activate mock payments", () => {
  const old = process.env.NODE_ENV;
  const provider = process.env.PAYMENT_PROVIDER;
  Object.assign(process.env, { NODE_ENV: "production" });
  process.env.PAYMENT_PROVIDER = "mock";
  assert.throws(() => paymentProvider());
  Object.assign(process.env, { NODE_ENV: old });
  process.env.PAYMENT_PROVIDER = provider;
});

import { safeReturnPath } from "../lib/navigation";
test("login return path rejects external and backslash-normalized redirects", () => {
  const origin = "https://store.example";
  assert.equal(safeReturnPath("/checkout", origin), "/checkout");
  for (const value of [
    "https://evil.example",
    "//evil.example",
    String.raw`/\evil.example`,
    "javascript:alert(1)",
  ])
    assert.equal(safeReturnPath(value, origin), "/account");
});
