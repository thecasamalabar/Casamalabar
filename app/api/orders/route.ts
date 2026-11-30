import { api } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { orderInclude } from "@/lib/orders";
export const GET = api(async (request) => {
  const user = await requireUser();
  const page = Math.max(
    1,
    Math.min(
      10000,
      Math.floor(Number(new URL(request.url).searchParams.get("page")) || 1),
    ),
  );
  return db.order.findMany({
    where: { userId: user.id },
    include: orderInclude,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * 20,
    take: 20,
  });
});
