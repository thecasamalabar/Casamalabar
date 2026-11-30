import { api, boundedBody } from "@/lib/http";
import { required } from "@/lib/config";
import { AppError } from "@/lib/errors";
import { stripeClient, settlePayment, failPayment } from "@/lib/payments";
export const POST = api(async (request) => {
  if (Number(request.headers.get("content-length") || 0) > 1048576)
    throw new AppError(413, "Request too large.");
  const signature = request.headers.get("stripe-signature");
  if (!signature) throw new AppError(400, "Signature is required.");
  const body = (await boundedBody(request, 1048576)).toString("utf8");
  let event;
  try {
    event = stripeClient().webhooks.constructEvent(
      body,
      signature,
      required("STRIPE_WEBHOOK_SECRET"),
    );
  } catch {
    throw new AppError(400, "Invalid webhook signature.");
  }
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object;
    const id = session.metadata?.orderId;
    if (id && session.payment_status === "paid")
      await settlePayment(
        id,
        "stripe",
        session.amount_total!,
        session.currency!,
        session.id,
      );
  }
  if (
    event.type === "checkout.session.expired" ||
    event.type === "checkout.session.async_payment_failed"
  ) {
    const id = event.data.object.metadata?.orderId;
    if (id) await failPayment(id, "stripe");
  }
  return { received: true };
});
