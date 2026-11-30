import { z } from "zod";
import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
export const GET = api(async (request) => {
  await requireAdmin();
  const p = new URL(request.url).searchParams;
  const page = Math.max(
    1,
    Math.min(10000, Math.floor(Number(p.get("page")) || 1)),
  );
  const q = (p.get("q") || "").slice(0, 120);
  const where = {
    ...(q
      ? {
          OR: [
            { sku: { contains: q, mode: "insensitive" as const } },
            {
              product: { name: { contains: q, mode: "insensitive" as const } },
            },
          ],
        }
      : {}),
    ...(p.get("stock") === "low"
      ? { stock: { lte: 10 } }
      : p.get("stock") === "out"
        ? { stock: 0 }
        : {}),
  };
  return {
    variants: await db.productVariant.findMany({
      where,
      include: { product: { select: { name: true } } },
      orderBy: [{ stock: "asc" }, { id: "asc" }],
      take: 20,
      skip: (page - 1) * 20,
    }),
    count: await db.productVariant.count({ where }),
  };
});
export const PATCH = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  const { id, stock, expectedStock } = z
    .object({
      id: z.string(),
      stock: z.number().int().min(0).max(100000),
      expectedStock: z.number().int().min(0),
    })
    .parse(await jsonBody(request));
  const updated = await db.productVariant.updateMany({
    where: { id, stock: expectedStock },
    data: { stock },
  });
  if (!updated.count)
    throw new AppError(
      409,
      "Stock changed during editing. Reload before saving.",
    );
  return { ok: true };
});
