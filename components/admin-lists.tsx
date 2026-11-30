"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { request } from "@/lib/client";
import { money } from "@/lib/money";
import { useShop } from "./provider";
type Product = {
  id: string;
  name: string;
  sku: string;
  active: boolean;
  category: { name: string };
  variants: { price: number; stock: number }[];
};
type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  active: boolean;
  _count: { products: number };
};
type Order = {
  id: string;
  number: string;
  status: string;
  total: number;
  createdAt: string;
  user: { name: string; email: string };
  payment: { status: string; transactionId: string | null } | null;
};
type Customer = {
  id: string;
  name: string;
  email: string;
  active: boolean;
  _count: { orders: number };
};
type Variant = {
  id: string;
  sku: string;
  label: string;
  stock: number;
  product: { name: string };
};
type Data = {
  products?: Product[];
  orders?: Order[];
  customers?: Customer[];
  variants?: Variant[];
  count: number;
};
export function AdminList({
  kind,
}: {
  kind: "products" | "orders" | "customers" | "inventory";
}) {
  const [data, setData] = useState<Data>({ count: 0 });
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const { notify } = useShop();
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(
        await request<Data>(
          `/api/admin/${kind}?q=${encodeURIComponent(search)}&page=${page}&${kind === "orders" ? "status" : kind === "inventory" ? "stock" : "category"}=${encodeURIComponent(filter)}`,
        ),
      );
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }, [kind, search, page, filter]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (kind === "products")
      request<Category[]>("/api/admin/categories")
        .then(setCategories)
        .catch(() => {});
  }, [kind]);
  async function remove(id: string) {
    if (
      !confirm("Delete this product? Products with orders cannot be deleted.")
    )
      return;
    try {
      await request(`/api/admin/products/${id}`, { method: "DELETE" });
      notify("Product deleted");
      await load();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Unable to delete.");
    }
  }
  return (
    <>
      <div className="admin-heading">
        <div>
          <p className="eyebrow">STORE MANAGEMENT</p>
          <h1>{kind.charAt(0).toUpperCase() + kind.slice(1)}</h1>
        </div>
        {kind === "products" && (
          <Link className="button" href="/admin/products/new">
            + Add product
          </Link>
        )}
      </div>
      <section className="panel">
        <form
          className="admin-filters"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(query);
          }}
        >
          <input
            aria-label={`Search ${kind}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${kind}…`}
          />
          {kind === "orders" && (
            <select
              aria-label="Order status"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {[
                "PENDING",
                "CONFIRMED",
                "PROCESSING",
                "SHIPPED",
                "DELIVERED",
                "CANCELLED",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          {kind === "inventory" && (
            <select
              aria-label="Stock filter"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All stock</option>
              <option value="low">Low stock (≤10)</option>
              <option value="out">Out of stock</option>
            </select>
          )}
          {kind === "products" && (
            <select
              aria-label="Category filter"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <button className="button">Search</button>
        </form>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {loading ? (
          <p role="status">Loading…</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {(kind === "products"
                    ? [
                        "Product",
                        "Category",
                        "Price from",
                        "Stock",
                        "Status",
                        "Actions",
                      ]
                    : kind === "orders"
                      ? [
                          "Order",
                          "Customer",
                          "Date",
                          "Payment",
                          "Status",
                          "Total",
                        ]
                      : kind === "customers"
                        ? ["Customer", "Email", "Orders", "Status", "Actions"]
                        : ["Product / Pack", "SKU", "Stock available", "Update"]
                  ).map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.products?.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/admin/products/${p.id}`}>
                        <b>{p.name}</b>
                      </Link>
                      <small>{p.sku}</small>
                    </td>
                    <td>{p.category.name}</td>
                    <td>
                      {p.variants.length
                        ? money(Math.min(...p.variants.map((v) => v.price)))
                        : "—"}
                    </td>
                    <td>{p.variants.reduce((s, v) => s + v.stock, 0)}</td>
                    <td>
                      <span className="badge">
                        {p.active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link href={`/admin/products/${p.id}`}>Edit</Link>
                        <button onClick={() => remove(p.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {data.orders?.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/admin/orders/${o.id}`}>{o.number}</Link>
                    </td>
                    <td>
                      {o.user.name}
                      <small>{o.user.email}</small>
                    </td>
                    <td>{new Date(o.createdAt).toLocaleDateString("en-IN")}</td>
                    <td>
                      {o.payment?.status}
                      {o.payment?.transactionId && (
                        <small>{o.payment.transactionId}</small>
                      )}
                    </td>
                    <td>
                      <span className="badge">{o.status}</span>
                    </td>
                    <td>{money(o.total)}</td>
                  </tr>
                ))}
                {data.customers?.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/customers/${c.id}`}>{c.name}</Link>
                    </td>
                    <td>{c.email}</td>
                    <td>{c._count.orders}</td>
                    <td>
                      <span className="badge">
                        {c.active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/customers/${c.id}`}>
                        View customer →
                      </Link>
                    </td>
                  </tr>
                ))}
                {data.variants?.map((v) => (
                  <InventoryRow
                    key={`${v.id}-${v.stock}`}
                    variant={v}
                    onSave={load}
                  />
                ))}
              </tbody>
            </table>
            {!data.count && <p className="empty">No matching records.</p>}
          </div>
        )}
        <nav className="pagination">
          <button
            disabled={page === 1 || loading}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} · {data.count} records
          </span>
          <button
            disabled={page * 20 >= data.count || loading}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </nav>
      </section>
    </>
  );
}
function InventoryRow({
  variant: v,
  onSave,
}: {
  variant: Variant;
  onSave: () => Promise<void>;
}) {
  const [stock, setStock] = useState(v.stock);
  const [busy, setBusy] = useState(false);
  const { notify } = useShop();
  return (
    <tr>
      <td>
        {v.product.name}
        <small>{v.label}</small>
      </td>
      <td>{v.sku}</td>
      <td>
        <input
          type="number"
          min={0}
          max={100000}
          value={stock}
          aria-label={`Stock for ${v.sku}`}
          onChange={(e) => setStock(Number(e.target.value))}
        />
      </td>
      <td>
        <button
          className="button small"
          disabled={busy || stock === v.stock}
          onClick={async () => {
            setBusy(true);
            try {
              await request("/api/admin/inventory", {
                method: "PATCH",
                body: JSON.stringify({
                  id: v.id,
                  stock,
                  expectedStock: v.stock,
                }),
              });
              notify("Stock updated");
              await onSave();
            } catch (e) {
              notify(e instanceof Error ? e.message : "Unable to update.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Save stock
        </button>
      </td>
    </tr>
  );
}
export function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [edit, setEdit] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState("");
  const { notify } = useShop();
  async function load() {
    setCategories(await request<Category[]>("/api/admin/categories"));
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);
  return (
    <>
      <div className="admin-heading">
        <div>
          <p className="eyebrow">ORGANISE THE COLLECTION</p>
          <h1>Categories</h1>
        </div>
        <button
          className="button"
          onClick={() => {
            setEdit(null);
            setImage("");
            setOpen(true);
          }}
        >
          + Add category
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <section className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Slug</th>
              <th>Products</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.slug}</td>
                <td>{c._count.products}</td>
                <td>{c.active ? "Active" : "Hidden"}</td>
                <td>
                  <div className="table-actions">
                    <button
                      onClick={() => {
                        setEdit(c);
                        setImage(c.image);
                        setOpen(true);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={async () => {
                        if (
                          !confirm(
                            `Delete ${c.name}? It must have no products.`,
                          )
                        )
                          return;
                        try {
                          await request(`/api/admin/categories/${c.id}`, {
                            method: "DELETE",
                          });
                          await load();
                          notify("Category deleted");
                        } catch (e) {
                          setError(
                            e instanceof Error
                              ? e.message
                              : "Unable to delete.",
                          );
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {open && (
        <dialog open className="modal" aria-labelledby="category-title">
          <form
            className="panel"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const f = new FormData(e.currentTarget);
              try {
                await request(
                  `/api/admin/categories${edit ? "/" + edit.id : ""}`,
                  {
                    method: edit ? "PUT" : "POST",
                    body: JSON.stringify({
                      name: f.get("name"),
                      slug: f.get("slug"),
                      description: f.get("description"),
                      image,
                      active: f.get("active") === "on",
                    }),
                  },
                );
                setOpen(false);
                await load();
                notify("Category saved");
                setError("");
              } catch (e) {
                setError(e instanceof Error ? e.message : "Unable to save.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <h2 id="category-title">{edit ? "Edit" : "Add"} category</h2>
            <label>
              Name
              <input
                name="name"
                defaultValue={edit?.name}
                required
                maxLength={80}
              />
            </label>
            <label>
              Slug
              <input
                name="slug"
                defaultValue={edit?.slug}
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
              />
            </label>
            <label>
              Description
              <textarea
                name="description"
                defaultValue={edit?.description}
                maxLength={1500}
              />
            </label>
            <label>
              Image URL
              <input value={image} onChange={(e) => setImage(e.target.value)} />
            </label>
            <label>
              Upload image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setBusy(true);
                  try {
                    const f = new FormData();
                    f.set("file", file);
                    const r = await request<{ url: string }>(
                      "/api/admin/upload",
                      { method: "POST", body: f },
                    );
                    setImage(r.url);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Upload failed.");
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                name="active"
                defaultChecked={edit?.active ?? true}
              />{" "}
              Visible in store
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <button className="button" disabled={busy}>
                Save category
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
