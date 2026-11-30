import { Prisma, OrderStatus } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "./db";
import { checkoutSchema } from "./validation";
import { totals, validateStock } from "./money";
import { AppError } from "./errors";
export const orderInclude = { items: true, address: true, payment: true };
export const transitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};
export async function serializable<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.$transaction(fn, {
        isolationLevel: "Serializable",
        timeout: 15000,
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2034" &&
        attempt < 2
      )
        continue;
      throw e;
    }
  }
  throw new AppError(409, "Please retry your request.");
}
export async function createOrder(
  userId: string,
  input: z.infer<typeof checkoutSchema>,
  provider: string,
) {
  return serializable(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: orderInclude,
    });
    if (existing) {
      if (existing.userId !== userId)
        throw new AppError(409, "Checkout key already used.");
      return existing;
    }
    const cart = await tx.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    category: true,
                    images: { orderBy: { position: "asc" } },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!cart?.items.length) throw new AppError(400, "Your basket is empty.");
    const amounts = totals(
      cart.items.map((i) => ({ price: i.variant.price, quantity: i.quantity })),
      input.promo,
    );
    if (amounts.total < 100 || amounts.total > 50000000)
      throw new AppError(400, "Order total must be between ₹1 and ₹5,00,000.");
    for (const item of [...cart.items].sort((a, b) =>
      a.variantId.localeCompare(b.variantId),
    )) {
      validateStock(
        item.variant.stock,
        item.quantity,
        item.variant.active &&
          item.variant.product.active &&
          item.variant.product.category.active,
      );
      const updated = await tx.productVariant.updateMany({
        where: {
          id: item.variantId,
          stock: { gte: item.quantity },
          active: true,
        },
        data: { stock: { decrement: item.quantity } },
      });
      if (updated.count !== 1)
        throw new AppError(409, "Stock changed. Please check your basket.");
    }
    const address = await tx.address.create({
      data: { ...input.address, userId },
    });
    const order = await tx.order.create({
      data: {
        userId,
        addressId: address.id,
        number: `CM-${randomUUID().slice(0, 8).toUpperCase()}`,
        idempotencyKey: input.idempotencyKey,
        ...amounts,
        expiresAt: new Date(Date.now() + 60 * 60000),
        items: {
          create: cart.items.map((i) => ({
            variantId: i.variantId,
            name: i.variant.product.name,
            sku: i.variant.sku,
            variantLabel: i.variant.label,
            image: i.variant.product.images[0]?.url || "",
            price: i.variant.price,
            quantity: i.quantity,
          })),
        },
        payment: { create: { provider, amount: amounts.total } },
      },
      include: orderInclude,
    });
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return order;
  });
}
export async function releaseInventory(
  tx: Prisma.TransactionClient,
  id: string,
) {
  const order = await tx.order.findUniqueOrThrow({
    where: { id },
    include: { items: true },
  });
  const locked = await tx.order.updateMany({
    where: { id, inventoryReleased: false },
    data: { inventoryReleased: true, status: "CANCELLED" },
  });
  if (locked.count)
    for (const item of order.items) {
      if (item.variantId)
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
    }
}
export async function updateOrder(
  id: string,
  status: OrderStatus,
  trackingNumber: string,
) {
  return serializable(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: orderInclude,
    });
    if (!order) throw new AppError(404, "Order not found.");
    if (order.refundPending)
      throw new AppError(
        409,
        "A refund is in progress. Retry the refund before changing fulfilment.",
      );
    if (status !== order.status && !transitions[order.status].includes(status))
      throw new AppError(409, "This order status transition is not allowed.");
    if (
      status !== "PENDING" &&
      status !== "CANCELLED" &&
      order.payment?.status !== "PAID"
    )
      throw new AppError(409, "Payment must be received first.");
    if (status === "CANCELLED") {
      if (order.payment?.status === "PAID")
        throw new AppError(409, "Refund this order before cancelling it.");
      await releaseInventory(tx, id);
    }
    return tx.order.update({
      where: { id },
      data: { status, trackingNumber },
      include: orderInclude,
    });
  });
}
