import { Prisma } from "@prisma/client";
import { db } from "./db";
export const productInclude = {
  category: true,
  images: { orderBy: { position: "asc" as const } },
  variants: { where: { active: true }, orderBy: { price: "asc" as const } },
};
export async function listProducts(params: URLSearchParams) {
  const page = Math.max(
    1,
    Math.min(10000, Math.floor(Number(params.get("page")) || 1)),
  );
  const q = (params.get("q") || "").slice(0, 120);
  const category = params.get("category");
  const min = Math.max(0, Number(params.get("min")) || 0) * 100;
  const max = Math.min(100000, Number(params.get("max")) || 100000) * 100;
  const sort = params.get("sort") || "featured";
  const where: Prisma.ProductWhereInput = {
    active: true,
    category: { active: true, ...(category ? { slug: category } : {}) },
    variants: {
      some: {
        active: true,
        price: { gte: min, lte: max },
        ...(params.get("available") === "1" ? { stock: { gt: 0 } } : {}),
      },
    },
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { sku: { contains: q, mode: "insensitive" } },
            { category: { name: { contains: q, mode: "insensitive" } } },
            {
              variants: { some: { sku: { contains: q, mode: "insensitive" } } },
            },
          ],
        }
      : {}),
  };
  const count = await db.product.count({ where });
  // Prisma cannot order by the minimum related variant price. A parameterized SQL query
  // returns IDs in price order; all filtering remains in the typed Prisma query above.
  let products: Prisma.ProductGetPayload<{ include: typeof productInclude }>[];
  if (sort === "price-asc" || sort === "price-desc") {
    const ids = (
      await db.product.findMany({ where, select: { id: true } })
    ).map((p) => p.id);
    if (!ids.length) products = [];
    else {
      const direction =
        sort === "price-asc" ? Prisma.sql`ASC` : Prisma.sql`DESC`;
      const rows = await db.$queryRaw<{ productId: string }[]>(
        Prisma.sql`SELECT "productId", MIN(price) AS price FROM "ProductVariant" WHERE active = true AND "productId" IN (${Prisma.join(ids)}) GROUP BY "productId" ORDER BY price ${direction}, "productId" LIMIT 12 OFFSET ${(page - 1) * 12}`,
      );
      const found = await db.product.findMany({
        where: { id: { in: rows.map((r) => r.productId) } },
        include: productInclude,
      });
      products = rows.map((r) => found.find((p) => p.id === r.productId)!);
    }
  } else {
    products = await db.product.findMany({
      where,
      include: productInclude,
      take: 12,
      skip: (page - 1) * 12,
      orderBy:
        sort === "name"
          ? [{ name: "asc" }, { id: "asc" }]
          : sort === "newest"
            ? [{ createdAt: "desc" }, { id: "asc" }]
            : [{ featured: "desc" }, { name: "asc" }, { id: "asc" }],
    });
  }
  return { products, count, page, pages: Math.ceil(count / 12) };
}
