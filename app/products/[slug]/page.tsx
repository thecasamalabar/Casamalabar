import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { productInclude } from "@/lib/catalog";
import { ProductControls } from "@/components/product-controls";
import { Gallery } from "@/components/gallery";
import { ProductCard } from "@/components/product-card";
import { appUrl } from "@/lib/config";
async function getProduct(slug: string) {
  return db.product.findFirst({
    where: { slug, active: true, category: { active: true } },
    include: productInclude,
  });
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Product not found" };
  return {
    title: p.name,
    description: p.shortDescription,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: {
      title: p.name,
      description: p.shortDescription,
      images: p.images.map((i) => ({ url: i.url, alt: i.alt })),
    },
  };
}
export default async function Product({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const related = await db.product.findMany({
    where: { categoryId: p.categoryId, id: { not: p.id }, active: true },
    include: productInclude,
    take: 4,
  });
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.shortDescription,
    image: p.images.map((i) => new URL(i.url, appUrl()).href),
    sku: p.sku,
    brand: { "@type": "Brand", name: "Casamalabar" },
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      url: `${appUrl()}/products/${p.slug}`,
      priceCurrency: "INR",
      price: v.price / 100,
      availability: v.stock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      sku: v.sku,
    })),
  };
  return (
    <main id="main" className="container page-space">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\u003c"),
        }}
      />
      <nav className="breadcrumbs">
        <Link href="/products">Spices</Link>
        <span>/</span>
        <Link href={`/categories/${p.category.slug}`}>{p.category.name}</Link>
        <span>/</span>
        <span>{p.name}</span>
      </nav>
      <div className="product-detail">
        <Gallery images={p.images} />
        <div>
          <p className="eyebrow">{p.category.name}</p>
          <h1>{p.name}</h1>
          <p className="lead">{p.shortDescription}</p>
          <ProductControls variants={p.variants} />
          <div className="detail-accordions">
            <details open>
              <summary>The flavour story</summary>
              <p className="preserve-lines">{p.description}</p>
            </details>
            <details>
              <summary>Ingredients & origin</summary>
              <p>
                <b>Ingredients:</b> {p.ingredients}
              </p>
              <p>
                <b>Origin:</b> {p.origin}
              </p>
            </details>
            <details>
              <summary>Storage & specifications</summary>
              <p className="preserve-lines">{p.specifications}</p>
            </details>
            <details>
              <summary>Shipping & returns</summary>
              <p>
                Delivery within India. See our{" "}
                <Link href="/shipping">shipping and returns policy</Link> for
                details.
              </p>
            </details>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="section">
          <p className="eyebrow">GOOD COMPANY FOR YOUR PANTRY</p>
          <h2>
            You might also <em>love.</em>
          </h2>
          <div className="product-grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
