import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { db } from "./db";
import { currentUser, GUEST_COOKIE, cookieOptions, hashToken } from "./auth";
import { totals } from "./money";
export const cartInclude = {
  items: {
    orderBy: { id: "asc" as const },
    include: {
      variant: {
        include: {
          product: {
            include: {
              images: { orderBy: { position: "asc" as const } },
              category: true,
              variants: {
                where: { active: true },
                orderBy: { weightGrams: "asc" as const },
              },
            },
          },
        },
      },
    },
  },
};
export async function getCart(create = false) {
  const user = await currentUser();
  if (user) {
    if (create)
      return db.cart.upsert({
        where: { userId: user.id },
        create: { userId: user.id },
        update: {},
        include: cartInclude,
      });
    return db.cart.findUnique({
      where: { userId: user.id },
      include: cartInclude,
    });
  }
  const jar = await cookies();
  let token = jar.get(GUEST_COOKIE)?.value;
  if (!token && !create) return null;
  if (!token) {
    token = randomBytes(32).toString("hex");
    jar.set(GUEST_COOKIE, token, { ...cookieOptions, maxAge: 30 * 86400 });
  }
  const guestHash = hashToken(token);
  if (create)
    return db.cart.upsert({
      where: { guestHash },
      create: { guestHash },
      update: {},
      include: cartInclude,
    });
  return db.cart.findUnique({ where: { guestHash }, include: cartInclude });
}
export async function mergeGuestCart(userId: string) {
  const jar = await cookies();
  const token = jar.get(GUEST_COOKIE)?.value;
  if (!token) return;
  await db.$transaction(async (tx) => {
    const guest = await tx.cart.findUnique({
      where: { guestHash: hashToken(token) },
      include: cartInclude,
    });
    if (!guest) return;
    const cart = await tx.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
    for (const item of guest.items) {
      if (
        !item.variant.active ||
        !item.variant.product.active ||
        !item.variant.product.category.active ||
        item.variant.stock === 0
      )
        continue;
      const existing = await tx.cartItem.findUnique({
        where: {
          cartId_variantId: { cartId: cart.id, variantId: item.variantId },
        },
      });
      const quantity = Math.min(
        99,
        item.variant.stock,
        item.quantity + (existing?.quantity || 0),
      );
      await tx.cartItem.upsert({
        where: {
          cartId_variantId: { cartId: cart.id, variantId: item.variantId },
        },
        create: { cartId: cart.id, variantId: item.variantId, quantity },
        update: { quantity },
      });
    }
    await tx.cart.delete({ where: { id: guest.id } });
  });
  jar.delete(GUEST_COOKIE);
}
export async function cartResponse(promo = "") {
  const cart = await getCart();
  const items = cart?.items || [];
  return {
    items,
    ...totals(
      items.map((i) => ({ price: i.variant.price, quantity: i.quantity })),
      promo,
    ),
  };
}
