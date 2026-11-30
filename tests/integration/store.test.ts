import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../../lib/db";
import { readFile } from "node:fs/promises";
import { reconcileExpiredOrders } from "../../lib/payments";
const origin = process.env.APP_URL || "http://localhost:3000";
class Client {
  cookie = "";
  async call(
    path: string,
    method = "GET",
    body?: unknown,
    originHeader = origin,
  ) {
    const response = await fetch(`${origin}${path}`, {
      method,
      headers: {
        ...(method !== "GET"
          ? { "Content-Type": "application/json", Origin: originHeader }
          : {}),
        Cookie: this.cookie,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      redirect: "manual",
    });
    for (const c of response.headers.getSetCookie()) {
      const pair = c.split(";")[0];
      const name = pair.split("=")[0];
      const rest = this.cookie
        .split("; ")
        .filter((s) => s && !s.startsWith(name + "="));
      this.cookie = [...rest, pair].join("; ");
    }
    const content = await response.text();
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(content);
    } catch {
      data = { html: content };
    }
    return { status: response.status, data };
  }
}
test("complete store lifecycle and authorization", async (t) => {
  if (
    !process.env.DATABASE_URL ||
    !process.env.ADMIN_EMAIL ||
    !process.env.ADMIN_PASSWORD
  )
    throw new Error(
      "Integration tests require a running development server, database and seeded admin.",
    );
  const admin = new Client();
  const customer = new Client();
  const other = new Client();
  const guest = new Client();
  const run = randomUUID().slice(0, 8);
  let categoryId = "";
  let productId = "";
  let variantId = "";
  let orderId = "";
  await t.test("anonymous and cross-origin admin writes fail", async () => {
    assert.equal((await guest.call("/api/admin/products")).status, 401);
    assert.equal(
      (
        await guest.call(
          "/api/admin/products",
          "POST",
          {},
          "https://evil.example",
        )
      ).status,
      403,
    );
  });
  await t.test(
    "administrator signs in; no hash appears in session",
    async () => {
      const r = await admin.call("/api/auth/login", "POST", {
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
      });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.ok(!JSON.stringify(r.data).includes("passwordHash"));
      assert.equal((await admin.call("/api/admin/products")).status, 200);
    },
  );
  await t.test(
    "image upload re-encodes real images and rejects fake image bytes",
    async () => {
      const form = new FormData();
      form.set(
        "file",
        new Blob([await readFile("public/images/black-pepper.jpg")], {
          type: "image/jpeg",
        }),
        "pepper.jpg",
      );
      const upload = await fetch(origin + "/api/admin/upload", {
        method: "POST",
        headers: { Cookie: admin.cookie, Origin: origin },
        body: form,
      });
      assert.equal(upload.status, 200, await upload.clone().text());
      const image = (await upload.json()) as { url: string };
      const img = await fetch(origin + image.url);
      assert.equal(img.status, 200);
      assert.equal(img.headers.get("content-type"), "image/webp");
      const bad = new FormData();
      bad.set(
        "file",
        new Blob(["not an image"], { type: "image/jpeg" }),
        "invalid.jpg",
      );
      assert.equal(
        (
          await fetch(origin + "/api/admin/upload", {
            method: "POST",
            headers: { Cookie: admin.cookie, Origin: origin },
            body: bad,
          })
        ).status,
        400,
      );
    },
  );
  await t.test(
    "oversized JSON and unsigned payment callbacks are rejected",
    async () => {
      assert.equal(
        (
          await admin.call("/api/admin/products", "POST", {
            name: "a".repeat(70000),
          })
        ).status,
        413,
      );
      assert.equal(
        (await guest.call("/api/payments/webhook", "POST", {})).status,
        400,
      );
    },
  );
  await t.test("category and product CRUD validate and persist", async () => {
    const c = await admin.call("/api/admin/categories", "POST", {
      name: `Test ${run}`,
      slug: `test-${run}`,
      description: "Integration test category",
      image: "/images/black-pepper.jpg",
      active: true,
    });
    assert.equal(c.status, 200, JSON.stringify(c.data));
    categoryId = c.data.id as string;
    const bad = await admin.call("/api/admin/products", "POST", {
      name: "Invalid",
    });
    assert.equal(bad.status, 400);
    const p = await admin.call("/api/admin/products", "POST", {
      name: `Test pepper ${run}`,
      slug: `test-pepper-${run}`,
      sku: `TEST-${run}`,
      categoryId,
      shortDescription: "Integration test whole pepper.",
      description: "Whole pepper reserved for integration tests only.",
      ingredients: "Pepper",
      origin: "India",
      specifications: "Test data",
      active: true,
      featured: false,
      images: [{ url: "/images/black-pepper.jpg", alt: "Pepper" }],
      variants: [
        {
          sku: `TEST-${run}-100`,
          label: "100 g",
          weightGrams: 100,
          price: 10000,
          compareAtPrice: null,
          stock: 2,
          active: true,
        },
      ],
    });
    assert.equal(p.status, 200, JSON.stringify(p.data));
    productId = p.data.id as string;
    const detail = await admin.call(`/api/admin/products/${productId}`);
    const variants = detail.data.variants as { id: string }[];
    variantId = variants[0].id;
    assert.equal(
      (
        await admin.call(`/api/admin/categories/${categoryId}`, "PUT", {
          name: `Updated ${run}`,
          slug: `test-${run}`,
          description: "Updated description",
          image: "/images/black-pepper.jpg",
          active: true,
        })
      ).status,
      200,
    );
    const update = {
      ...detail.data,
      name: `Updated pepper ${run}`,
      variants: (detail.data.variants as { stock: number }[]).map((v) => ({
        ...v,
        expectedStock: v.stock,
      })),
    };
    assert.equal(
      (await admin.call(`/api/admin/products/${productId}`, "PUT", update))
        .status,
      200,
    );
  });
  await t.test(
    "guest cart survives registration; customer cannot self-assign admin",
    async () => {
      assert.equal(
        (await customer.call("/api/cart", "PUT", { variantId, quantity: 2 }))
          .status,
        200,
      );
      const r = await customer.call("/api/auth/register", "POST", {
        name: "Test Customer",
        email: `customer-${run}@example.test`,
        password: randomUUID(),
        role: "ADMIN",
      });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.equal((r.data.user as { role: string }).role, "CUSTOMER");
      const cart = await customer.call("/api/cart");
      assert.equal((cart.data.items as unknown[]).length, 1);
      assert.equal(cart.data.total, 26000);
    },
  );
  await t.test(
    "customer is blocked from every administrator resource",
    async () => {
      for (const path of [
        "/api/admin/products",
        "/api/admin/categories",
        "/api/admin/orders",
        "/api/admin/customers",
        "/api/admin/inventory",
        `/api/admin/products/${productId}`,
        `/api/admin/categories/${categoryId}`,
      ]) {
        const r = await customer.call(
          path,
          path.includes("/categories/") ? "PUT" : "GET",
          path.includes("/categories/") ? {} : undefined,
        );
        assert.equal(r.status, 403, path);
      }
      assert.equal(
        (await customer.call("/api/admin/upload", "POST", {})).status,
        403,
      );
      const page = await customer.call("/admin");
      assert.ok(
        page.status === 307 || String(page.data.html).includes("NEXT_REDIRECT"),
      );
      assert.ok(!String(page.data.html).includes("Total sales"));
    },
  );
  const checkoutKey = randomUUID();
  const address = {
    name: "Test Customer",
    email: `customer-${run}@example.test`,
    phone: "9876543210",
    line1: "Test street 123",
    line2: "",
    city: "Kochi",
    state: "Kerala",
    pincode: "682001",
    country: "IN",
  };
  await t.test(
    "checkout ignores tampered prices, snapshots items, reserves stock and is idempotent",
    async () => {
      const body = {
        address,
        idempotencyKey: checkoutKey,
        promo: "",
        total: 1,
        price: 1,
      };
      const first = await customer.call("/api/checkout", "POST", body);
      assert.equal(first.status, 200, JSON.stringify(first.data));
      orderId = first.data.orderId as string;
      const second = await customer.call("/api/checkout", "POST", body);
      assert.equal(second.status, 200);
      assert.equal(second.data.orderId, orderId);
      const order = await customer.call(`/api/orders/${orderId}`);
      assert.equal(order.data.total, 26000);
      assert.equal(order.data.status, "PENDING");
      const variant = await db.productVariant.findUniqueOrThrow({
        where: { id: variantId },
      });
      assert.equal(variant.stock, 0);
    },
  );
  await t.test(
    "insufficient stock cannot be added or ordered; another user cannot access an order",
    async () => {
      const r = await other.call("/api/auth/register", "POST", {
        name: "Other Customer",
        email: `other-${run}@example.test`,
        password: randomUUID(),
      });
      assert.equal(r.status, 200);
      assert.equal((await other.call(`/api/orders/${orderId}`)).status, 404);
      assert.equal(
        (await other.call("/api/cart", "PUT", { variantId, quantity: 1 }))
          .status,
        409,
      );
    },
  );
  await t.test(
    "test payment cannot be performed by another user; successful callback is idempotent",
    async () => {
      assert.equal(
        (
          await other.call("/api/payments/mock", "POST", {
            orderId,
            success: true,
          })
        ).status,
        404,
      );
      assert.equal(
        (
          await customer.call("/api/payments/mock", "POST", {
            orderId,
            success: true,
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await customer.call("/api/payments/mock", "POST", {
            orderId,
            success: true,
          })
        ).status,
        200,
      );
      const order = await customer.call(`/api/orders/${orderId}`);
      assert.equal(order.data.status, "CONFIRMED");
      assert.equal((order.data.payment as { status: string }).status, "PAID");
      assert.equal(
        (
          await db.productVariant.findUniqueOrThrow({
            where: { id: variantId },
          })
        ).stock,
        0,
      );
    },
  );
  await t.test(
    "invalid order transitions fail; refund restores stock once",
    async () => {
      assert.equal(
        (
          await admin.call(`/api/admin/orders/${orderId}`, "PATCH", {
            status: "DELIVERED",
            trackingNumber: "",
          })
        ).status,
        409,
      );
      assert.equal(
        (
          await admin.call(`/api/admin/orders/${orderId}`, "POST", {
            action: "refund",
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await admin.call(`/api/admin/orders/${orderId}`, "POST", {
            action: "refund",
          })
        ).status,
        409,
      );
      assert.equal(
        (
          await db.productVariant.findUniqueOrThrow({
            where: { id: variantId },
          })
        ).stock,
        2,
      );
    },
  );
  await t.test(
    "atomic stock checks prevent competing customers from overselling",
    async () => {
      await customer.call("/api/cart", "PUT", { variantId, quantity: 2 });
      await other.call("/api/cart", "PUT", { variantId, quantity: 2 });
      const results = await Promise.all([
        customer.call("/api/checkout", "POST", {
          address,
          idempotencyKey: randomUUID(),
          promo: "",
        }),
        other.call("/api/checkout", "POST", {
          address,
          idempotencyKey: randomUUID(),
          promo: "",
        }),
      ]);
      assert.equal(
        results.filter((r) => r.status === 200).length,
        1,
        JSON.stringify(results),
      );
      assert.equal(
        results.filter((r) => r.status === 409).length,
        1,
        JSON.stringify(results),
      );
      const index = results.findIndex((r) => r.status === 200);
      await [customer, other][index].call(
        `/api/orders/${results[index].data.orderId}`,
        "POST",
        { action: "cancel" },
      );
      assert.equal(
        (
          await db.productVariant.findUniqueOrThrow({
            where: { id: variantId },
          })
        ).stock,
        2,
      );
    },
  );
  await t.test("expired unpaid test orders restore reservations", async () => {
    await customer.call("/api/cart", "PUT", { variantId, quantity: 1 });
    const checkout = await customer.call("/api/checkout", "POST", {
      address,
      idempotencyKey: randomUUID(),
      promo: "",
    });
    assert.equal(checkout.status, 200);
    const id = checkout.data.orderId as string;
    await db.order.update({
      where: { id },
      data: { expiresAt: new Date(Date.now() - 2 * 3600000) },
    });
    const result = await reconcileExpiredOrders();
    assert.equal(result.resolved, 1);
    assert.equal(
      (await db.productVariant.findUniqueOrThrow({ where: { id: variantId } }))
        .stock,
      2,
    );
    assert.equal(
      (await customer.call(`/api/orders/${id}`)).data.status,
      "CANCELLED",
    );
  });
  await t.test("inventory rejects a stale admin edit", async () => {
    assert.equal(
      (
        await admin.call("/api/admin/inventory", "PATCH", {
          id: variantId,
          stock: 9,
          expectedStock: 100,
        })
      ).status,
      409,
    );
  });
  await t.test(
    "disabled account sessions immediately lose access",
    async () => {
      const user = await db.user.findUniqueOrThrow({
        where: { email: `customer-${run}@example.test` },
      });
      assert.equal(
        (
          await admin.call(`/api/admin/customers/${user.id}`, "PATCH", {
            active: false,
          })
        ).status,
        200,
      );
      assert.equal((await customer.call("/api/orders")).status, 401);
    },
  );
  await t.test(
    "deletion protects order history; unused category deletes",
    async () => {
      assert.equal(
        (await admin.call(`/api/admin/products/${productId}`, "DELETE")).status,
        409,
      );
      const c = await admin.call("/api/admin/categories", "POST", {
        name: "Unused test",
        slug: `unused-${run}`,
        description: "",
        image: "",
        active: false,
      });
      assert.equal(
        (await admin.call(`/api/admin/categories/${c.data.id}`, "DELETE"))
          .status,
        200,
      );
    },
  );
  await t.test("logout invalidates administrator session", async () => {
    assert.equal((await admin.call("/api/auth/logout", "POST")).status, 200);
    assert.equal((await admin.call("/api/admin/products")).status, 401);
  });
  await db.$disconnect();
});
