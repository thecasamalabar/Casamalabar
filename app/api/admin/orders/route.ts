import { api } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { OrderStatus } from "@prisma/client";
export const GET = api(async (request) => {
  await requireAdmin();
  const p = new URL(request.url).searchParams;
  const q = (p.get("q") || "").slice(0, 120);
  const page = Math.max(
    1,
    Math.min(10000, Math.floor(Number(p.get("page")) || 1)),
  );
  const status = p.get("status");
  const where = {
    ...(q
      ? {
          OR: [
            { number: { contains: q, mode: "insensitive" as const } },
            { user: { email: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
    ...(status && Object.values(OrderStatus).includes(status as OrderStatus)
      ? { status: status as OrderStatus }
      : {}),
  };
  return {
    orders: await db.order.findMany({
      where,
      include: { payment: true, user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
      skip: (page - 1) * 20,
    }),
    count: await db.order.count({ where }),
  };
});
