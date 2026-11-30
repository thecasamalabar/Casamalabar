import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { orderUpdateSchema } from "@/lib/validation";
import { db } from "@/lib/db";
import { orderInclude, updateOrder } from "@/lib/orders";
import { cancelUnpaidOrder, refundOrder } from "@/lib/payments";
import { z } from "zod";
const getId = (r: Request) => new URL(r.url).pathname.split("/").pop()!;
export const GET = api(async (request) => {
  await requireAdmin();
  return db.order.findUniqueOrThrow({
    where: { id: getId(request) },
    include: orderInclude,
  });
});
export const PATCH = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  const { status, trackingNumber } = orderUpdateSchema.parse(
    await jsonBody(request),
  );
  if (status === "CANCELLED") {
    await cancelUnpaidOrder(getId(request));
    return { ok: true };
  }
  return updateOrder(getId(request), status, trackingNumber);
});
export const POST = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  z.object({ action: z.literal("refund") }).parse(await jsonBody(request));
  await refundOrder(getId(request));
  return { ok: true };
});
