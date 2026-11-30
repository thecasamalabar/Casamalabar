import Link from "next/link";
import { db } from "@/lib/db";
import { listProducts } from "@/lib/catalog";
import { ProductCard } from "./product-card";
export async function CatalogView({
  searchParams,
  category,
}: {
  searchParams: Record<string, string | string[] | undefined>;
  category?: string;
}) {
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([k, v]) => {
    if (typeof v === "string") params.set(k, v);
  });
  if (category) params.set("category", category);
  const [result, categories] = await Promise.all([
    listProducts(params),
    db.category.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  function pageUrl(n: number) {
    const p = new URLSearchParams(params);
    p.set("page", String(n));
    return `?${p}`;
  }
  return (
    <>
      <form
        id="search"
        className="filters"
        action={category ? `/categories/${category}` : "/products"}
      >
        <label className="search-field">
          Find your spice
          <input
            type="search"
            name="q"
            defaultValue={params.get("q") || ""}
            placeholder="Search spices, aromas, ingredients…"
          />
        </label>
        <label>
          Collection
          <select
            name="category"
            defaultValue={params.get("category") || ""}
            disabled={!!category}
          >
            <option value="">All collections</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Min ₹
          <input
            type="number"
            name="min"
            min="0"
            defaultValue={params.get("min") || ""}
            placeholder="0"
          />
        </label>
        <label>
          Max ₹
          <input
            type="number"
            name="max"
            min="0"
            defaultValue={params.get("max") || ""}
            placeholder="Any"
          />
        </label>
        <label>
          Sort by
          <select name="sort" defaultValue={params.get("sort") || "featured"}>
            <option value="featured">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name</option>
            <option value="newest">Newest</option>
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            name="available"
            value="1"
            defaultChecked={params.get("available") === "1"}
          />{" "}
          In stock
        </label>
        <button className="button">Apply</button>
      </form>
      <div className="catalog-count">
        <span>{result.count} spices to discover</span>
        <Link href={category ? `/categories/${category}` : "/products"}>
          Clear filters
        </Link>
      </div>
      {result.products.length ? (
        <div className="product-grid">
          {result.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h2>No matching spices.</h2>
          <p>Try a different search or clear your filters.</p>
        </div>
      )}
      <nav className="pagination" aria-label="Product pagination">
        {result.page > 1 && (
          <Link className="button outline" href={pageUrl(result.page - 1)}>
            Previous
          </Link>
        )}
        <span>
          Page {result.page} of {Math.max(1, result.pages)}
        </span>
        {result.page < result.pages && (
          <Link className="button outline" href={pageUrl(result.page + 1)}>
            Next
          </Link>
        )}
      </nav>
    </>
  );
}
