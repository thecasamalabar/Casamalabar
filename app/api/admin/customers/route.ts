import { api } from "@/lib/http";
import { requireAdmin, safeUserSelect } from "@/lib/auth";
import { db } from "@/lib/db";
export const GET = api(async (request) => {
  await requireAdmin();
  const p = new URL(request.url).searchParams;
  const q = (p.get("q") || "").slice(0, 120);
  const page = Math.max(
    1,
    Math.min(10000, Math.floor(Number(p.get("page")) || 1)),
  );
  const where = {
    role: "CUSTOMER" as const,
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  return {
    customers: await db.user.findMany({
      where,
      select: { ...safeUserSelect, _count: { select: { orders: true } } },
      take: 20,
      skip: (page - 1) * 20,
      orderBy: { createdAt: "desc" },
    }),
    count: await db.user.count({ where }),
  };
});
