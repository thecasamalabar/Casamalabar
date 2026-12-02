import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Leaf,
  PackageCheck,
  CookingPot,
  Truck,
} from "lucide-react";
import { db } from "@/lib/db";
import { productInclude } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { money } from "@/lib/money";
export const dynamic = "force-dynamic";
export default async function Home() {
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: {
        active: true,
        featured: true,
        category: { active: true },
        variants: { some: { active: true } },
      },
      include: productInclude,
      take: 4,
      orderBy: { name: "asc" },
    }),
    db.category.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      take: 6,
    }),
  ]);
  return (
    <main id="main">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span /> FROM THE MALABAR COAST, WITH LOVE
          </p>
          <div className="launch-note" role="status">
            <span className="launch-indicator" aria-hidden="true" />
            <span className="launch-copy">
              <strong>We’ll be serving you soon</strong>
              <small>
                A little more time, a lot of care. We can’t wait to welcome you.
              </small>
            </span>
          </div>
          <h1>
            Good food
            <br />
            begins with
            <br />
            <em>great spices.</em>
          </h1>
          <p className="hero-description">
            The warmth of cinnamon. The boldness of pepper.
            <br />A little of our home, in every meal you make.
          </p>
          <Link className="button" href="/products">
            Explore the spice collection <ArrowUpRight size={19} />
          </Link>
          <div className="hero-note">
            <span>01 /</span> Authentic flavours. Straight from Kerala.
          </div>
        </div>
        <div className="hero-photo">
          <Image
            src="/images/spices%20hero.png"
            alt="Aromatic whole spices in wooden spoons, ready for cooking"
            fill
            priority
            sizes="(max-width: 760px) 100vw, 52vw"
          />
          <div className="photo-shade" />
          <div className="hero-photo-caption">
            <span>
              SMALL INGREDIENTS.
              <br />
              EXTRAORDINARY FLAVOUR.
            </span>
            <span className="round-seal">
              ROOTED
              <br />
              <b>in Kerala</b>
              <br />
              MADE FOR YOUR KITCHEN
            </span>
          </div>
        </div>
      </section>
      <div className="benefit-strip container">
        <span>
          <Leaf /> Thoughtfully sourced
        </span>
        <span>
          <PackageCheck /> Carefully packed
        </span>
        <span>
          <CookingPot /> Made for everyday cooking
        </span>
        <span>
          <Truck /> Delivered across India
        </span>
      </div>
      <section className="section container">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE PANTRY EDIT</p>
            <h2>
              Little essentials.
              <br />
              <em>Big character.</em>
            </h2>
          </div>
          <div>
            <p>Meet the spices you’ll reach for, again and again.</p>
            <Link className="text-link" href="/products">
              Shop all spices <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
          {!products.length && (
            <p>Our collection is being prepared. Check back soon.</p>
          )}
        </div>
      </section>
      <section className="collection-section">
        <div className="container">
          <p className="eyebrow">FIND YOUR FLAVOUR</p>
          <div className="section-heading">
            <h2>
              A world of spice.
              <br />
              <em>Your kind of kitchen.</em>
            </h2>
            <span>Whole, ground, fragrant & bold.</span>
          </div>
          <div className="collections">
            {categories.map((c, i) => (
              <Link
                href={`/categories/${c.slug}`}
                key={c.id}
                className="collection"
              >
                <span className="collection-number">0{i + 1}</span>
                {c.image && (
                  <div className="collection-thumb">
                    <Image src={c.image} alt={c.name} fill sizes="90px" />
                  </div>
                )}
                <h3>{c.name}</h3>
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="story-section container">
        <div className="story-photo">
          <Image
            src="/images/black-pepper.jpg"
            alt="The textured surface of aromatic whole black peppercorns"
            fill
            sizes="(max-width: 760px) 100vw, 50vw"
          />
          <span>OUR ROOTS RUN DEEP.</span>
        </div>
        <div className="story-copy">
          <p className="eyebrow">A TASTE OF WHERE WE COME FROM</p>
          <h2>
            More than an ingredient.
            <br />
            <em>A connection to home.</em>
          </h2>
          <p>
            In Kerala, a meal is a way of bringing people together. A crackle of
            mustard. A pinch of turmeric. The unmistakable warmth of freshly
            crushed pepper.
          </p>
          <p>
            Casamalabar takes inspiration from those familiar kitchens. We
            bring a thoughtful collection of spices to your shelf, so you can
            make something worth sharing.
          </p>
          <Link className="text-link" href="/about">
            Discover our story <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
      <section className="quality-band">
        <div className="container">
          <p className="eyebrow">NOTHING COMPLICATED. JUST GOOD SPICE.</p>
          <h2>
            Flavour first.
            <br />
            <em>Always.</em>
          </h2>
          <div className="quality-grid">
            <div>
              <span>01</span>
              <h3>Know your ingredients</h3>
              <p>
                Clear ingredients, pack sizes and origins on every product page.
              </p>
            </div>
            <div>
              <span>02</span>
              <h3>A place in your pantry</h3>
              <p>
                Everyday essentials and fragrant finishing touches, in sizes
                that suit your cooking.
              </p>
            </div>
            <div>
              <span>03</span>
              <h3>Let the spice speak</h3>
              <p>
                Distinctive aromas and textures. Simple ingredients with plenty
                to say.
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="section container review-section">
        <p className="eyebrow">FROM YOUR KITCHEN</p>
        <h2>
          Every good meal
          <br />
          <em>has a story.</em>
        </h2>
        <p>
          Our first customer stories are still to come.
          <br />
          We look forward to being part of yours.
        </p>
        <Link className="text-link" href="/products">
          Find your next favourite <ArrowUpRight size={18} />
        </Link>
      </section>
      <section className="promo container">
        <div>
          <p className="eyebrow">MAKE ROOM FOR FLAVOUR</p>
          <h2>Restock your rituals.</h2>
          <p>
            Free shipping on orders from{" "}
            {money(Number(process.env.FREE_SHIPPING_THRESHOLD_PAISE || 79900))}.
          </p>
        </div>
        <Link className="button light" href="/products">
          Fill your pantry <ArrowUpRight size={18} />
        </Link>
      </section>
    </main>
  );
}
