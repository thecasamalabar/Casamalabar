import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { CatalogView } from "@/components/catalog-view";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const c = await db.category.findUnique({
    where: { slug: (await params).slug },
  });
  return { title: c?.name || "Collection", description: c?.description };
}
export default async function Category({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const slug = (await params).slug;
  const c = await db.category.findUnique({ where: { slug } });
  if (!c?.active) notFound();
  return (
    <main id="main" className="container page-space">
      <div className="page-title">
        <p className="eyebrow">A CASAMALABAR COLLECTION</p>
        <h1>{c.name}</h1>
        <p>{c.description}</p>
      </div>
      <CatalogView searchParams={await searchParams} category={slug} />
    </main>
  );
}
