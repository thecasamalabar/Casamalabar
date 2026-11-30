import { z } from "zod";
import { api, sameOrigin, jsonBody, rateLimit } from "@/lib/http";
import { cartSchema } from "@/lib/validation";
import { cartResponse, getCart } from "@/lib/cart";
import { db } from "@/lib/db";
import { validateStock } from "@/lib/money";
import { AppError } from "@/lib/errors";
export const GET = api(async (request) =>
  cartResponse(new URL(request.url).searchParams.get("promo") || ""),
);
export const PUT = api(async (request) => {
  sameOrigin(request);
  await rateLimit(request, "cart", "", 300);
  const input = cartSchema.parse(await jsonBody(request));
  const variant = await db.productVariant.findUnique({
    where: { id: input.variantId },
    include: { product: { include: { category: true } } },
  });
  if (!variant) throw new AppError(404, "Pack not found.");
  if (input.quantity > 0)
    validateStock(
      variant.stock,
      input.quantity,
      variant.active &&
        variant.product.active &&
        variant.product.category.active,
    );
  const cart = (await getCart(true))!;
  if (input.quantity === 0)
    await db.cartItem.deleteMany({
      where: { cartId: cart.id, variantId: variant.id },
    });
  else
    await db.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
      create: {
        cartId: cart.id,
        variantId: variant.id,
        quantity: input.quantity,
      },
      update: { quantity: input.quantity },
    });
  await db.cart.update({
    where: { id: cart.id },
    data: { updatedAt: new Date() },
  });
  return cartResponse();
});

export const PATCH = api(async (request) => {
  sameOrigin(request);
  const input = z
    .object({ variantId: z.string(), newVariantId: z.string() })
    .parse(await jsonBody(request));
  const cart = await getCart();
  if (!cart) throw new AppError(404, "Basket not found.");
  if (input.variantId === input.newVariantId) return cartResponse();
  await db.$transaction(async (tx) => {
    const old = await tx.cartItem.findUnique({
      where: {
        cartId_variantId: { cartId: cart.id, variantId: input.variantId },
      },
      include: { variant: true },
    });
    const next = await tx.productVariant.findUnique({
      where: { id: input.newVariantId },
      include: { product: { include: { category: true } } },
    });
    if (!old || !next || old.variant.productId !== next.productId)
      throw new AppError(400, "Choose a pack of the same product.");
    const existing = await tx.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId: next.id } },
    });
    const quantity = old.quantity + (existing?.quantity || 0);
    validateStock(
      next.stock,
      quantity,
      next.active && next.product.active && next.product.category.active,
    );
    await tx.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId: next.id } },
      create: { cartId: cart.id, variantId: next.id, quantity },
      update: { quantity },
    });
    await tx.cartItem.delete({ where: { id: old.id } });
  });
  await db.cart.update({
    where: { id: cart.id },
    data: { updatedAt: new Date() },
  });
  return cartResponse();
});
