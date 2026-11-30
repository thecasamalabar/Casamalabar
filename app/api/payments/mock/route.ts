import { z } from "zod";
import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { paymentProvider } from "@/lib/config";
import { settlePayment, failPayment } from "@/lib/payments";
export const POST = api(async (request) => {
  sameOrigin(request);
  if (paymentProvider() !== "mock") throw new AppError(404, "Not found.");
  const user = await requireUser();
  const { orderId, success } = z
    .object({ orderId: z.string(), success: z.boolean() })
    .parse(await jsonBody(request));
  const order = await db.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: { payment: true },
  });
  if (!order || order.payment?.provider !== "mock")
    throw new AppError(404, "Order not found.");
  if (success)
    await settlePayment(orderId, "mock", order.total, order.currency);
  else await failPayment(orderId, "mock");
  return { url: `/account/orders/${orderId}` };
});
