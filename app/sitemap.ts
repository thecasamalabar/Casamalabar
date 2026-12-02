import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/config";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: { active: true, category: { active: true } },
      select: { slug: true, updatedAt: true },
    }),
    db.category.findMany({
      where: { active: true },
      select: { slug: true, updatedAt: true },
    }),
  ]);
  return [
    ...["", "/products", "/categories", "/about", "/quality", "/contact"].map(
      (p) => ({
        url: appUrl() + p,
      }),
    ),
    ...products.map((p) => ({
      url: `${appUrl()}/products/${p.slug}`,
      lastModified: p.updatedAt,
    })),
    ...categories.map((c) => ({
      url: `${appUrl()}/categories/${c.slug}`,
      lastModified: c.updatedAt,
    })),
  ];
}
