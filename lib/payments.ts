import Stripe from "stripe";
import { db } from "./db";
import { appUrl, required } from "./config";
import { AppError } from "./errors";
import { orderInclude, releaseInventory, serializable } from "./orders";
import {
  captureRazorpayPayment,
  createRazorpayOrder,
  fetchRazorpayPayment,
  listRazorpayOrderPayments,
  refundRazorpayPayment,
  type RazorpayPayment,
} from "./razorpay";
export const stripeClient = () =>
  new Stripe(required("STRIPE_SECRET_KEY"), {
    timeout: 20000,
    maxNetworkRetries: 2,
  });
export async function startPayment(orderId: string) {
  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: orderInclude,
  });
  if (order.payment?.status === "PAID")
    return { orderId, url: `/account/orders/${orderId}` };
  if (order.status !== "PENDING")
    throw new AppError(409, "This order can no longer be paid.");
  if (order.payment?.provider === "mock")
    return {
      orderId,
      url: `/checkout/test-payment?order=${orderId}`,
      mock: true,
    };
  if (order.payment?.provider === "razorpay") {
    if (order.payment.providerId) {
      if (await settleRazorpayOrder(orderId))
        return { orderId, url: `/account/orders/${orderId}` };
    } else {
      if (!order.expiresAt || order.expiresAt.getTime() < Date.now())
        throw new AppError(
          409,
          "The payment window has ended. Cancel this order and start again.",
        );
      const razorpayOrder = await createRazorpayOrder(
        order.total,
        order.currency,
        order.number,
        order.id,
      );
      await db.payment.updateMany({
        where: { orderId, providerId: null },
        data: { providerId: razorpayOrder.id },
      });
    }
    return { orderId, url: `/checkout/razorpay?order=${orderId}` };
  }
  const stripe = stripeClient();
  if (order.payment?.providerId) {
    const session = await stripe.checkout.sessions.retrieve(
      order.payment.providerId,
    );
    if (session.payment_status === "paid") {
      await settlePayment(
        orderId,
        "stripe",
        session.amount_total!,
        session.currency!,
        session.id,
      );
      return { orderId, url: `/account/orders/${orderId}` };
    }
    if (session.status === "open" && session.url)
      return { orderId, url: session.url };
    throw new AppError(
      409,
      "Payment session has ended. Check the order status.",
    );
  }
  if (!order.expiresAt || order.expiresAt.getTime() < Date.now() + 31 * 60000) {
    const recovered = await recoverStripeSession(orderId);
    if (recovered?.url && recovered.status === "open")
      return { orderId, url: recovered.url };
    throw new AppError(
      409,
      "The payment window has ended. Cancel this order and start again.",
    );
  }
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      client_reference_id: order.id,
      customer_email: order.address.email,
      metadata: { orderId },
      line_items: [
        {
          price_data: {
            currency: "inr",
            product_data: {
              name: `Casamalabar order ${order.number}`,
              description: order.items
                .map((i) => `${i.name} ${i.variantLabel} × ${i.quantity}`)
                .join(", ")
                .slice(0, 500),
            },
            unit_amount: order.total,
          },
          quantity: 1,
        },
      ],
      success_url: `${appUrl()}/account/orders/${order.id}?payment=return`,
      cancel_url: `${appUrl()}/account/orders/${order.id}?payment=cancelled`,
      expires_at: Math.floor(order.expiresAt!.getTime() / 1000),
    },
    { idempotencyKey: order.id },
  );
  await db.payment.update({
    where: { orderId },
    data: { providerId: session.id },
  });
  return { orderId, url: session.url! };
}
export async function settlePayment(
  orderId: string,
  provider: string,
  amount: number,
  currency: string,
  providerId?: string,
  transactionId?: string,
) {
  return serializable(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });
    if (
      !order ||
      order.payment?.provider !== provider ||
      order.total !== amount ||
      currency.toUpperCase() !== order.currency ||
      (order.payment.providerId &&
        providerId &&
        order.payment.providerId !== providerId)
    )
      throw new AppError(400, "Payment does not match this order.");
    if (order.payment.status === "PAID") return order;
    if (order.status === "CANCELLED" || order.inventoryReleased)
      throw new AppError(
        409,
        "Order was cancelled. Payment requires reconciliation.",
      );
    await tx.payment.update({
      where: { orderId },
      data: {
        status: "PAID",
        ...(providerId ? { providerId } : {}),
        ...(transactionId ? { transactionId, failureReason: null } : {}),
      },
    });
    return tx.order.update({
      where: { id: orderId },
      data: { status: "CONFIRMED", expiresAt: null },
    });
  });
}
export async function failPayment(
  orderId: string,
  provider: string,
  details?: { transactionId: string; failureReason?: string | null },
) {
  await serializable(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });
    if (
      !order ||
      order.payment?.provider !== provider ||
      order.payment.status === "PAID" ||
      order.payment.status === "REFUNDED"
    )
      return;
    await tx.payment.update({
      where: { orderId },
      data: {
        status: "FAILED",
        ...(details
          ? {
              transactionId: details.transactionId,
              failureReason: details.failureReason?.slice(0, 500) || null,
            }
          : {}),
      },
    });
    await releaseInventory(tx, orderId);
  });
}
export async function cancelUnpaidOrder(orderId: string) {
  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { payment: true },
  });
  if (order.payment?.status === "PAID")
    throw new AppError(409, "Paid orders require a refund.");
  if (order.payment?.provider === "stripe") {
    // Recover an interrupted session creation using Stripe's original idempotency key.
    if (
      !order.payment.providerId &&
      order.expiresAt &&
      order.expiresAt.getTime() >= Date.now() + 31 * 60000
    )
      await startPayment(orderId);
    const stripe = stripeClient();
    const session = await recoverStripeSession(orderId);
    if (!session) {
      if (order.createdAt.getTime() > Date.now() - 30 * 60000)
        throw new AppError(
          409,
          "Payment creation may still be in progress. Please retry shortly.",
        );
      await failPayment(orderId, "stripe");
      return;
    }
    if (session.payment_status === "paid") {
      await settlePayment(
        orderId,
        "stripe",
        session.amount_total!,
        session.currency!,
        session.id,
      );
      throw new AppError(409, "Payment has already been received.");
    }
    if (session.status === "complete")
      throw new AppError(409, "Payment is processing. Wait for confirmation.");
    if (session.status === "open")
      await stripe.checkout.sessions.expire(session.id);
  }
  if (
    order.payment?.provider === "razorpay" &&
    (await settleRazorpayOrder(orderId))
  )
    throw new AppError(409, "Payment has already been received.");
  await failPayment(orderId, order.payment!.provider);
}
export async function refundOrder(orderId: string) {
  const order = await serializable(async (tx) => {
    const record = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { payment: true },
    });
    if (
      record.payment?.status !== "PAID" ||
      !["CONFIRMED", "PROCESSING"].includes(record.status)
    )
      throw new AppError(
        409,
        "Only paid, unshipped orders can be refunded here.",
      );
    await tx.order.update({
      where: { id: orderId },
      data: { refundPending: true },
    });
    return record;
  });
  if (
    order.payment?.status !== "PAID" ||
    !["CONFIRMED", "PROCESSING"].includes(order.status)
  )
    throw new AppError(
      409,
      "Only paid, unshipped orders can be refunded here.",
    );
  if (order.payment.provider === "stripe") {
    const stripe = stripeClient();
    const session = await stripe.checkout.sessions.retrieve(
      order.payment.providerId!,
    );
    const paymentIntent =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id;
    if (!paymentIntent)
      throw new AppError(409, "Payment is not refundable yet.");
    const refund = await stripe.refunds.create(
      { payment_intent: paymentIntent },
      { idempotencyKey: `refund-${orderId}` },
    );
    if (refund.status !== "succeeded")
      throw new AppError(
        409,
        "Refund is pending. Reconcile in Stripe before retrying.",
      );
  } else if (order.payment.provider === "razorpay") {
    if (!order.payment.transactionId)
      throw new AppError(409, "Payment is not refundable yet.");
    const payment = await fetchRazorpayPayment(order.payment.transactionId);
    if (payment.amount_refunded < payment.amount) {
      const refund = await refundRazorpayPayment(payment.id);
      if (refund.status === "failed")
        throw new AppError(
          409,
          "Refund failed. Reconcile in Razorpay before retrying.",
        );
    }
  } else if (process.env.NODE_ENV === "production")
    throw new AppError(403, "Test payments are disabled.");
  await serializable(async (tx) => {
    await tx.payment.update({
      where: { orderId },
      data: { status: "REFUNDED" },
    });
    await releaseInventory(tx, orderId);
    await tx.order.update({
      where: { id: orderId },
      data: { refundPending: false },
    });
  });
}

// Recovers a session after the provider accepted it but a database write was interrupted.
// This path is rare; normal requests use the stored provider ID.
export async function recoverStripeSession(orderId: string) {
  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { payment: true },
  });
  const stripe = stripeClient();
  if (order.payment?.providerId)
    return stripe.checkout.sessions.retrieve(order.payment.providerId);
  for await (const session of stripe.checkout.sessions.list({
    limit: 100,
    created: {
      gte: Math.floor(order.createdAt.getTime() / 1000) - 5,
      lte: Math.ceil(order.createdAt.getTime() / 1000) + 3600,
    },
  })) {
    if (session.metadata?.orderId === orderId) {
      await db.payment.update({
        where: { orderId },
        data: { providerId: session.id },
      });
      return session;
    }
  }
  return null;
}
export async function reconcileExpiredOrders() {
  const pending = await db.order.findMany({
    where: {
      status: "PENDING",
      expiresAt: { lt: new Date(Date.now() - 5 * 60000) },
    },
    include: { payment: true },
    take: 100,
    orderBy: { createdAt: "asc" },
  });
  const report = { checked: pending.length, resolved: 0, retry: 0 };
  for (const order of pending) {
    try {
      if (order.payment?.provider === "stripe") {
        const session = await recoverStripeSession(order.id);
        if (session?.payment_status === "paid") {
          await settlePayment(
            order.id,
            "stripe",
            session.amount_total!,
            session.currency!,
            session.id,
          );
          report.resolved++;
          continue;
        }
        if (session?.status === "complete") {
          report.retry++;
          continue;
        }
        if (session?.status === "open")
          await stripeClient().checkout.sessions.expire(session.id);
      }
      if (
        order.payment?.provider === "razorpay" &&
        (await settleRazorpayOrder(order.id))
      ) {
        report.resolved++;
        continue;
      }
      await failPayment(order.id, order.payment!.provider);
      report.resolved++;
    } catch {
      report.retry++;
    }
  }
  return report;
}
// Applies a Razorpay payment fetched from the Razorpay API, never the browser's claim.
async function applyRazorpayPayment(orderId: string, payment: RazorpayPayment) {
  if (payment.status === "authorized")
    payment = await captureRazorpayPayment(payment);
  if (payment.status === "captured") {
    await settlePayment(
      orderId,
      "razorpay",
      payment.amount,
      payment.currency,
      payment.order_id,
      payment.id,
    );
    return "PAID";
  }
  if (payment.status === "failed") {
    await failPayment(orderId, "razorpay", {
      transactionId: payment.id,
      failureReason: payment.error_description,
    });
    return "FAILED";
  }
  return "PENDING";
}
export async function confirmRazorpayPayment(
  orderId: string,
  paymentId: string,
) {
  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { payment: true },
  });
  const payment = await fetchRazorpayPayment(paymentId);
  if (
    order.payment?.provider !== "razorpay" ||
    !order.payment.providerId ||
    payment.order_id !== order.payment.providerId
  )
    throw new AppError(400, "Payment does not match this order.");
  return applyRazorpayPayment(orderId, payment);
}
// Settles an order whose payment succeeded but whose confirmation never reached us.
export async function settleRazorpayOrder(orderId: string) {
  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { payment: true },
  });
  if (order.payment?.status === "PAID") return true;
  if (!order.payment?.providerId) return false;
  const payments = await listRazorpayOrderPayments(order.payment.providerId);
  const paid = payments.find(
    (p) => p.status === "captured" || p.status === "authorized",
  );
  return !!paid && (await applyRazorpayPayment(orderId, paid)) === "PAID";
}
