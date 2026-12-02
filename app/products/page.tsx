import { CatalogView } from "@/components/catalog-view";
export const metadata = {
  title: "Shop the spice collection",
  description:
    "Explore whole spices, ground spices and Kerala kitchen essentials.",
};
export default async function Products({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main id="main" className="container page-space products-page">
      <div className="page-title products-title">
        <p className="eyebrow">THE CASAMALABAR COLLECTION</p>
        <h1>
          Find your <em>flavour.</em>
        </h1>
        <p>A little warmth. A little boldness. Something for every recipe.</p>
      </div>
      <CatalogView searchParams={await searchParams} />
    </main>
  );
}
