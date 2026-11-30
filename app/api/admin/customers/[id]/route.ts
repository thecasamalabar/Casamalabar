import { z } from "zod";
import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireAdmin, safeUserSelect } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
const getId = (r: Request) => new URL(r.url).pathname.split("/").pop()!;
export const GET = api(async (request) => {
  await requireAdmin();
  return db.user.findUniqueOrThrow({
    where: { id: getId(request) },
    select: {
      ...safeUserSelect,
      orders: {
        take: 50,
        orderBy: { createdAt: "desc" },
        include: { payment: true },
      },
    },
  });
});
export const PATCH = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  const { active } = z
    .object({ active: z.boolean() })
    .parse(await jsonBody(request));
  const user = await db.user.findUniqueOrThrow({
    where: { id: getId(request) },
  });
  if (user.role === "ADMIN")
    throw new AppError(403, "Administrator accounts cannot be changed here.");
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { active } }),
    db.session.deleteMany({ where: { userId: user.id } }),
  ]);
  return { ok: true };
});
