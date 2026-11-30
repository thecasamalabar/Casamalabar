import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { productSchema } from "@/lib/validation";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { serializable } from "@/lib/orders";
const getId = (r: Request) => new URL(r.url).pathname.split("/").pop()!;
export const GET = api(async (request) => {
  await requireAdmin();
  return db.product.findUniqueOrThrow({
    where: { id: getId(request) },
    include: { images: { orderBy: { position: "asc" } }, variants: true },
  });
});
export const PUT = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  const id = getId(request);
  const { variants, images, ...data } = productSchema.parse(
    await jsonBody(request),
  );
  return db.$transaction(async (tx) => {
    const product = await tx.product.findUniqueOrThrow({
      where: { id },
      include: { variants: true },
    });
    for (const v of variants)
      if (v.id && !product.variants.some((old) => old.id === v.id))
        throw new AppError(400, "Pack does not belong to this product.");
    await tx.product.update({
      where: { id },
      data: {
        ...data,
        images: {
          deleteMany: {},
          create: images.map((i, position) => ({ ...i, position })),
        },
      },
    });
    await tx.productVariant.updateMany({
      where: {
        productId: id,
        id: { notIn: variants.flatMap((v) => (v.id ? [v.id] : [])) },
      },
      data: { active: false },
    });
    for (const { id: variantId, expectedStock, ...v } of variants) {
      if (variantId) {
        if (expectedStock === undefined)
          throw new AppError(
            400,
            "Expected stock is required when editing an existing pack.",
          );
        const changed = await tx.productVariant.updateMany({
          where: { id: variantId, stock: expectedStock },
          data: v,
        });
        if (!changed.count)
          throw new AppError(
            409,
            "Stock changed while this product was open. Reload before saving.",
          );
      } else await tx.productVariant.create({ data: { ...v, productId: id } });
    }
    return { ok: true };
  });
});
export const DELETE = api(async (request) => {
  sameOrigin(request);
  await requireAdmin();
  const id = getId(request);
  return serializable(async (tx) => {
    const ordered = await tx.orderItem.count({
      where: { variant: { productId: id } },
    });
    if (ordered)
      throw new AppError(
        409,
        "This product appears in an order. Disable it to preserve inventory and order history.",
      );
    await tx.product.delete({ where: { id } });
    return { ok: true };
  });
});
