import Image from "next/image";
import Link from "next/link";
export const metadata = {
  title: "Our story",
  description:
    "A spice collection inspired by Kerala and the joy of everyday home cooking.",
};
export default function About() {
  return (
    <main id="main" className="container page-space">
      <div className="prose">
        <p className="eyebrow">OUR STORY</p>
        <h1>
          Rooted in Kerala.
          <br />
          <em>At home everywhere.</em>
        </h1>
        <p>
          A meal can hold a memory. The warmth of pepper in a familiar curry.
          Cardamom rising from a pot of tea. Tamarind lending its rounded tang
          to a family favourite.
        </p>
        <div className="story-hero-image">
          <Image
            src="/images/hero.jpg"
            alt="Whole spices arranged on a warm wooden surface"
            fill
            sizes="(max-width:760px) 100vw,800px"
          />
        </div>
        <h2>A connection to the kitchen.</h2>
        <p>
          Casamalabar is a spice collection inspired by Kerala’s food culture
          and the everyday pleasure of cooking. Our aim is simple: bring
          familiar ingredients together in a way that makes choosing, storing
          and using them straightforward.
        </p>
        <p>
          From a single whole spice to a fragrant blend, every product has a
          place in a recipe. Explore the taste, aroma, ingredients and pack
          sizes before choosing what belongs in your pantry.
        </p>
        <h2>Start with something simple.</h2>
        <p>
          Toast cumin. Crush pepper. Let cinnamon infuse. Good cooking often
          begins with a small ingredient and a little attention.
        </p>
        <Link className="button" href="/products">
          Explore our collection
        </Link>
      </div>
    </main>
  );
}
