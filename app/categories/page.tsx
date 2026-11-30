import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export const metadata = { title: "Spice collections" };
export default async function Categories() {
  const categories = await db.category.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });
  return (
    <main id="main" className="container page-space">
      <div className="page-title">
        <p className="eyebrow">THE COLLECTIONS</p>
        <h1>
          Many ways to
          <br />
          <em>make it delicious.</em>
        </h1>
      </div>
      <div className="category-grid">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/categories/${c.slug}`}
            className="category-tile"
          >
            {c.image && (
              <div>
                <Image
                  src={c.image}
                  alt={c.name}
                  fill
                  sizes="(max-width:760px) 100vw,33vw"
                />
              </div>
            )}
            <h2>{c.name}</h2>
            <p>{c.description}</p>
            <span className="text-link">Explore collection ↗</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
