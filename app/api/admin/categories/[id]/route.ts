import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { categorySchema } from "@/lib/validation";
import { db } from "@/lib/db";
const getId = (r: Request) => new URL(r.url).pathname.split("/").pop()!;
export const PUT = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  return db.category.update({
    where: { id: getId(request) },
    data: categorySchema.parse(await jsonBody(request)),
  });
});
export const DELETE = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  await db.category.delete({ where: { id: getId(request) } });
  return { ok: true };
});
