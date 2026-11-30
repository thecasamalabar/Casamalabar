import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { productSchema } from "@/lib/validation";
import { db } from "@/lib/db";
export const GET = api(async (request) => {
  await requireAdmin();
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") || "").slice(0, 120);
  const page = Math.max(
    1,
    Math.min(10000, Math.floor(Number(params.get("page")) || 1)),
  );
  const where = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { sku: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(params.get("category") ? { categoryId: params.get("category")! } : {}),
  };
  return {
    products: await db.product.findMany({
      where,
      include: { category: true, variants: true, images: true },
      orderBy: { createdAt: "desc" },
      take: 20,
      skip: (page - 1) * 20,
    }),
    count: await db.product.count({ where }),
  };
});
export const POST = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  const { variants, images, ...data } = productSchema.parse(
    await jsonBody(request),
  );
  return db.product.create({
    data: {
      ...data,
      variants: {
        create: variants.map(({ id: _id, expectedStock: _stock, ...v }) => v),
      },
      images: { create: images.map((i, position) => ({ ...i, position })) },
    },
  });
});
