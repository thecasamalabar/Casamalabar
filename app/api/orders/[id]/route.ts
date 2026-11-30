import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { orderInclude } from "@/lib/orders";
import { AppError } from "@/lib/errors";
import { startPayment, cancelUnpaidOrder } from "@/lib/payments";
import { z } from "zod";
const getId = (request: Request) =>
  new URL(request.url).pathname.split("/").pop()!;
export const GET = api(async (request) => {
  const user = await requireUser();
  const order = await db.order.findFirst({
    where: { id: getId(request), userId: user.id },
    include: orderInclude,
  });
  if (!order) throw new AppError(404, "Order not found.");
  return order;
});
export const POST = api(async (request) => {
  sameOrigin(request);
  const user = await requireUser();
  const order = await db.order.findFirst({
    where: { id: getId(request), userId: user.id },
  });
  if (!order) throw new AppError(404, "Order not found.");
  const { action } = z
    .object({ action: z.enum(["pay", "cancel"]) })
    .parse(await jsonBody(request));
  if (action === "pay") return startPayment(order.id);
  await cancelUnpaidOrder(order.id);
  return { ok: true };
});
