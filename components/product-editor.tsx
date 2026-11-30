"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { z } from "zod";
import { productSchema } from "@/lib/validation";
import { request } from "@/lib/client";
import { useShop } from "./provider";
type ProductInput = z.infer<typeof productSchema>;
const blankVariant = {
  sku: "",
  label: "100 g",
  weightGrams: 100,
  price: 10000,
  compareAtPrice: null,
  stock: 0,
  active: true,
};
const blank: ProductInput = {
  name: "",
  slug: "",
  sku: "",
  categoryId: "",
  shortDescription: "",
  description: "",
  ingredients: "",
  origin: "Kerala, India",
  specifications:
    "Store in an airtight container in a cool, dry place, away from sunlight.",
  active: true,
  featured: false,
  images: [],
  variants: [blankVariant],
};
export function ProductEditor({
  product,
  id,
  categories,
}: {
  product?: ProductInput;
  id?: string;
  categories: { id: string; name: string }[];
}) {
  const [data, setData] = useState<ProductInput>(
    (product
      ? {
          ...product,
          variants: product.variants.map((v) => ({
            ...v,
            expectedStock: v.stock,
          })),
        }
      : null) || { ...blank, categoryId: categories[0]?.id || "" },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const router = useRouter();
  const { notify } = useShop();
  function field<K extends keyof ProductInput>(key: K, value: ProductInput[K]) {
    setData((d) => ({ ...d, [key]: value }));
  }
  function variant(
    i: number,
    key: string,
    value: string | number | boolean | null,
  ) {
    setData((d) => ({
      ...d,
      variants: d.variants.map((v, n) =>
        n === i ? { ...v, [key]: value } : v,
      ),
    }));
  }
  return (
    <>
      <div className="admin-heading">
        <div>
          <Link className="text-link" href="/admin/products">
            ← Products
          </Link>
          <h1>{id ? "Edit product" : "Create product"}</h1>
        </div>
      </div>
      <form
        className="editor-layout"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await request(`/api/admin/products${id ? "/" + id : ""}`, {
              method: id ? "PUT" : "POST",
              body: JSON.stringify(data),
            });
            notify("Product saved");
            router.push("/admin/products");
            router.refresh();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Unable to save.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <div>
          <section className="panel">
            <h2>Product details</h2>
            <div className="form-grid">
              <label className="span-2">
                Product name
                <input
                  required
                  value={data.name}
                  onChange={(e) => field("name", e.target.value)}
                  maxLength={120}
                />
              </label>
              <label>
                URL slug
                <input
                  required
                  value={data.slug}
                  onChange={(e) => field("slug", e.target.value)}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                />
              </label>
              <label>
                Product SKU
                <input
                  required
                  value={data.sku}
                  onChange={(e) => field("sku", e.target.value)}
                />
              </label>
              <label className="span-2">
                Short description
                <textarea
                  required
                  maxLength={300}
                  value={data.shortDescription}
                  onChange={(e) => field("shortDescription", e.target.value)}
                />
              </label>
              <label className="span-2">
                Full description
                <textarea
                  className="tall"
                  required
                  value={data.description}
                  onChange={(e) => field("description", e.target.value)}
                />
              </label>
              <label>
                Ingredients
                <textarea
                  required
                  value={data.ingredients}
                  onChange={(e) => field("ingredients", e.target.value)}
                />
              </label>
              <label>
                Origin
                <input
                  required
                  value={data.origin}
                  onChange={(e) => field("origin", e.target.value)}
                />
              </label>
              <label className="span-2">
                Specifications & storage
                <textarea
                  value={data.specifications}
                  onChange={(e) => field("specifications", e.target.value)}
                />
              </label>
            </div>
          </section>
          <section className="panel">
            <h2>Images</h2>
            <p className="muted">
              Up to 8 JPEG, PNG or WebP images. 5 MB each. The first image is
              the cover.
            </p>
            <div className="editor-images">
              {data.images.map((image, i) => (
                <div key={i}>
                  <Image
                    src={image.url}
                    alt={image.alt}
                    width={120}
                    height={120}
                  />
                  <input
                    aria-label={`Image ${i + 1} description`}
                    value={image.alt}
                    onChange={(e) =>
                      field(
                        "images",
                        data.images.map((x, n) =>
                          n === i ? { ...x, alt: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      field(
                        "images",
                        data.images.filter((_, n) => n !== i),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <label>
              Upload product photographs
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading || data.images.length >= 8}
                onChange={async (e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length + data.images.length > 8) {
                    setError("Use no more than 8 images.");
                    return;
                  }
                  setUploading(true);
                  try {
                    const images = [...data.images];
                    for (const file of files) {
                      const f = new FormData();
                      f.append("file", file);
                      const result = await request<{ url: string }>(
                        "/api/admin/upload",
                        { method: "POST", body: f },
                      );
                      images.push({
                        url: result.url,
                        alt: data.name || "Product image",
                      });
                    }
                    field("images", images);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Upload failed.");
                  } finally {
                    setUploading(false);
                  }
                }}
              />
            </label>
            {uploading && <p role="status">Uploading…</p>}
          </section>
          <section className="panel">
            <div className="section-heading">
              <h2>Packs & pricing</h2>
              <button
                type="button"
                className="text-link"
                onClick={() =>
                  field("variants", [...data.variants, { ...blankVariant }])
                }
              >
                + Add pack
              </button>
            </div>
            <p className="muted">
              Prices below are in rupees. Stock is the number of packs
              available.
            </p>
            {data.variants.map((v, i) => (
              <div className="variant-editor" key={i}>
                <div className="form-grid">
                  <label>
                    Pack label
                    <input
                      value={v.label}
                      required
                      onChange={(e) => variant(i, "label", e.target.value)}
                    />
                  </label>
                  <label>
                    Variant SKU
                    <input
                      value={v.sku}
                      required
                      onChange={(e) => variant(i, "sku", e.target.value)}
                    />
                  </label>
                  <label>
                    Weight (g)
                    <input
                      type="number"
                      min={1}
                      required
                      value={v.weightGrams}
                      onChange={(e) =>
                        variant(i, "weightGrams", Number(e.target.value))
                      }
                    />
                  </label>
                  <label>
                    Selling price (₹)
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      required
                      value={v.price / 100}
                      onChange={(e) =>
                        variant(
                          i,
                          "price",
                          Math.round(Number(e.target.value) * 100),
                        )
                      }
                    />
                  </label>
                  <label>
                    Compare-at price (₹)
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      value={
                        v.compareAtPrice === null ? "" : v.compareAtPrice / 100
                      }
                      onChange={(e) =>
                        variant(
                          i,
                          "compareAtPrice",
                          e.target.value
                            ? Math.round(Number(e.target.value) * 100)
                            : null,
                        )
                      }
                    />
                  </label>
                  <label>
                    Stock
                    <input
                      type="number"
                      min={0}
                      required
                      value={v.stock}
                      onChange={(e) =>
                        variant(i, "stock", Number(e.target.value))
                      }
                    />
                  </label>
                </div>
                <div className="form-actions">
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={v.active}
                      onChange={(e) => variant(i, "active", e.target.checked)}
                    />{" "}
                    Pack available
                  </label>
                  <button
                    type="button"
                    disabled={data.variants.length === 1}
                    onClick={() =>
                      field(
                        "variants",
                        data.variants.filter((_, n) => n !== i),
                      )
                    }
                  >
                    Remove pack
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
        <aside>
          <section className="panel">
            <h2>Organisation</h2>
            <label>
              Category
              <select
                value={data.categoryId}
                required
                onChange={(e) => field("categoryId", e.target.value)}
              >
                <option value="">Choose category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={data.active}
                onChange={(e) => field("active", e.target.checked)}
              />{" "}
              Visible in store
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={data.featured}
                onChange={(e) => field("featured", e.target.checked)}
              />{" "}
              Featured on home page
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="button full" disabled={busy || uploading}>
              {busy ? "Saving…" : "Save product"}
            </button>
          </section>
        </aside>
      </form>
    </>
  );
}
