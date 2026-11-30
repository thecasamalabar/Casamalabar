import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ProductEditor } from "@/components/product-editor";
export default async function Page() {
  await requireAdmin();
  const categories = await db.category.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return <ProductEditor categories={categories} />;
}
