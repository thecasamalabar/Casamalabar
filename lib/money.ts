import { AppError } from "./errors";
export const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
export function calculateTotals(
  items: { price: number; quantity: number }[],
  options = { shipping: 6000, freeAbove: 79900, discountPercent: 0 },
) {
  let subtotal = 0;
  for (const item of items) {
    if (
      !Number.isSafeInteger(item.price) ||
      item.price < 0 ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    )
      throw new AppError(400, "Invalid cart item.");
    subtotal += item.price * item.quantity;
  }
  if (!Number.isSafeInteger(subtotal))
    throw new AppError(400, "Order value is too large.");
  const discount = Math.floor(
    (subtotal * Math.min(100, Math.max(0, options.discountPercent))) / 100,
  );
  const shipping =
    subtotal === 0 || subtotal - discount >= options.freeAbove
      ? 0
      : options.shipping;
  return {
    subtotal,
    discount,
    shipping,
    total: subtotal - discount + shipping,
  };
}
export function totals(
  items: { price: number; quantity: number }[],
  promo = "",
) {
  const code = process.env.PROMO_CODE;
  if (promo && (!code || promo.toUpperCase() !== code.toUpperCase()))
    throw new AppError(400, "This offer code is not valid.");
  const shipping = Number(process.env.SHIPPING_FEE_PAISE ?? 6000);
  const freeAbove = Number(process.env.FREE_SHIPPING_THRESHOLD_PAISE ?? 79900);
  const discountPercent =
    promo && code ? Number(process.env.PROMO_PERCENT ?? 0) : 0;
  if (
    ![shipping, freeAbove, discountPercent].every(Number.isSafeInteger) ||
    shipping < 0 ||
    freeAbove < 0 ||
    discountPercent < 0 ||
    discountPercent > 100
  )
    throw new Error("Invalid pricing configuration");
  return calculateTotals(items, { shipping, freeAbove, discountPercent });
}
export function validateStock(
  stock: number,
  quantity: number,
  available = true,
) {
  if (
    !available ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 99 ||
    stock < quantity
  )
    throw new AppError(
      409,
      "A selected pack is unavailable or has insufficient stock.",
    );
}
