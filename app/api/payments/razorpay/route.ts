import { z } from "zod";
import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { confirmRazorpayPayment } from "@/lib/payments";
import { validRazorpaySignature } from "@/lib/razorpay";
export const POST = api(async (request) => {
  sameOrigin(request);
  const user = await requireUser();
  const { orderId, paymentId, signature } = z
    .object({
      orderId: z.string().max(100),
      paymentId: z.string().max(100),
      signature: z.string().max(200).optional(),
    })
    .parse(await jsonBody(request));
  const order = await db.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: { payment: true },
  });
  if (
    !order ||
    order.payment?.provider !== "razorpay" ||
    !order.payment.providerId
  )
    throw new AppError(404, "Order not found.");
  if (
    signature !== undefined &&
    !validRazorpaySignature(order.payment.providerId, paymentId, signature)
  )
    throw new AppError(400, "Invalid payment signature.");
  const status = await confirmRazorpayPayment(orderId, paymentId);
  return {
    status,
    url: `/account/orders/${orderId}?payment=${status === "PAID" ? "return" : "failed"}`,
  };
});
