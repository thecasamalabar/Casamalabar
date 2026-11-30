import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ProductEditor } from "@/components/product-editor";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const product = await db.product.findUnique({
    where: { id: (await params).id },
    include: { variants: true, images: { orderBy: { position: "asc" } } },
  });
  if (!product) notFound();
  const categories = await db.category.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return (
    <ProductEditor product={product} id={product.id} categories={categories} />
  );
}
