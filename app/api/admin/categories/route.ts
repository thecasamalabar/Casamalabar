import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { categorySchema } from "@/lib/validation";
import { db } from "@/lib/db";
export const GET = api(async () => {
  await requireAdmin();
  return db.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
});
export const POST = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  return db.category.create({
    data: categorySchema.parse(await jsonBody(request)),
  });
});
