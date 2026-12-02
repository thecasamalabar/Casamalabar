import "dotenv/config";
import { hash } from "bcryptjs";
import { db } from "../lib/db";
import { registerSchema } from "../lib/validation";
async function main() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD)
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before seeding.");
  const credentials = registerSchema.parse({
    name: "Store administrator",
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  const existing = await db.user.findUnique({
    where: { email: credentials.email },
  });
  if (existing && existing.role !== "ADMIN")
    throw new Error(
      "ADMIN_EMAIL belongs to a customer. Choose a different administrator email.",
    );
  if (!existing)
    await db.user.create({
      data: {
        name: credentials.name,
        email: credentials.email,
        passwordHash: await hash(credentials.password, 12),
        role: "ADMIN",
      },
    });
  const categories = [
    [
      "Whole Spices",
      "whole-spices",
      "Bold, aromatic whole spices to toast, grind and make your own.",
      "black-pepper",
    ],
    [
      "Ground Spices",
      "ground-spices",
      "Colour and character, ready to stir into everyday favourites.",
      "turmeric",
    ],
    [
      "Kerala Specialties",
      "kerala-specialties",
      "Familiar ingredients inspired by the kitchens of Kerala.",
      "malabar tamarind",
    ],
    [
      "Seeds",
      "seeds",
      "Fragrant little essentials for tempering, roasting and finishing.",
      "fennel",
    ],
    [
      "Premium Spices",
      "premium-spices",
      "Distinctive aromas for recipes that deserve a little extra attention.",
      "cardamom",
    ],
    [
      "Spice Blends",
      "spice-blends",
      "Balanced spice combinations for flavourful home cooking.",
      "spice-blend",
    ],
  ];
  for (const [name, slug, description, image] of categories) {
    const category = await db.category.upsert({
      where: { slug },
      create: { name, slug, description, image: `/images/${image}.jpg` },
      update: {},
    });
    if (
      slug === "kerala-specialties" &&
      category.image === "/images/tamarind.jpg"
    ) {
      await db.category.update({
        where: { id: category.id },
        data: { image: "/images/malabar tamarind.jpg" },
      });
    }
  }
  // Illustrative sample catalogue only. Replace origins, ingredients, prices and stock
  // with verified supplier and packaging information before accepting live orders.
  const products = [
    {
      name: "Kerala Black Pepper",
      slug: "kerala-black-pepper",
      image: "black-pepper",
      category: "whole-spices",
      price: 14900,
      origin: "Kerala, India",
      ingredients: "Whole black pepper",
      short:
        "Bold heat, a woody aroma and the unmistakable character of Malabar.",
      description:
        "Crush just before cooking to release a lively, warming aroma. Add to pepper rasam, vegetable roasts, marinades or a simple bowl of soup. Whole peppercorns keep their character until you are ready to grind them.",
      featured: true,
    },
    {
      name: "Premium Cardamom",
      slug: "premium-cardamom",
      image: "cardamom",
      category: "premium-spices",
      price: 34900,
      origin: "India",
      ingredients: "Whole dried cardamom pods",
      short:
        "Fragrant pods with warm, sweet notes for chai, rice and celebration.",
      description:
        "Lightly crush the pods to release the aromatic seeds within. A little brings character to masala chai, fragrant rice, payasam and slow-cooked dishes. Use whole for a gentle infusion or grind the seeds for a more pronounced flavour.",
      featured: true,
    },
    {
      name: "Malabar Tamarind",
      slug: "malabar-tamarind",
      image: "malabar tamarind",
      category: "kerala-specialties",
      price: 8900,
      origin: "India",
      ingredients: "Dried tamarind",
      short:
        "A deep, fruity tang that brings curries and chutneys into balance.",
      description:
        "Soak a small portion in warm water and strain to make a tangy cooking extract. Tamarind gives sambar, rasam and chutneys a rounded sourness. Adjust the amount to your recipe and taste. May contain seeds and natural fibres.",
      featured: true,
    },
    {
      name: "Cinnamon Sticks",
      slug: "cinnamon-sticks",
      image: "cinnamon",
      category: "whole-spices",
      price: 12900,
      origin: "India",
      ingredients: "Cassia cinnamon bark",
      short:
        "Sweet, woody warmth for your morning tea and slow Sunday cooking.",
      description:
        "These cassia cinnamon sticks bring a robust, warming character to rice dishes, stews and spiced tea. Infuse whole sticks and remove before serving, or grind small pieces as your recipe requires. This product is cassia, not Ceylon cinnamon.",
      featured: true,
    },
    {
      name: "Kerala Turmeric",
      slug: "kerala-turmeric",
      image: "turmeric",
      category: "ground-spices",
      price: 6900,
      origin: "Kerala, India",
      ingredients: "Ground turmeric",
      short: "Earthy flavour and a golden glow for everyday cooking.",
      description:
        "A familiar foundation for curries, lentils and vegetable dishes. Stir a small amount into hot oil or combine with other ground spices. Its distinctive colour and earthy notes add depth without overpowering the dish.",
      featured: false,
    },
    {
      name: "Whole Cloves",
      slug: "whole-cloves",
      image: "cloves",
      category: "whole-spices",
      price: 19900,
      origin: "India",
      ingredients: "Whole dried cloves",
      short: "Intense, sweet spice with a wonderfully warming finish.",
      description:
        "Use a few whole cloves to perfume rice, sauces or tea. Their strong aroma works especially well alongside cinnamon and cardamom. Remove whole cloves before serving, or grind finely into your own spice blend.",
      featured: false,
    },
    {
      name: "Star Anise",
      slug: "star-anise",
      image: "star-anise",
      category: "premium-spices",
      price: 18900,
      origin: "India",
      ingredients: "Whole star anise",
      short: "A striking spice with sweet, liquorice-like depth.",
      description:
        "Add a whole star to a simmering broth or fragrant rice dish, then remove before serving. Its distinctive aroma pairs with cinnamon, cloves and ginger. Start with a little and allow the flavour to infuse slowly.",
      featured: false,
    },
    {
      name: "Fennel Seeds",
      slug: "fennel-seeds",
      image: "fennel",
      category: "seeds",
      price: 7900,
      origin: "India",
      ingredients: "Whole fennel seeds",
      short: "Sweet, fresh and aromatic, with a gentle anise note.",
      description:
        "Toast briefly to bring out their fragrance, then use whole or crushed in vegetable dishes, breads and spice blends. Fennel adds a gentle sweetness that complements chilli and tangy ingredients.",
      featured: false,
    },
    {
      name: "Cumin Seeds",
      slug: "cumin-seeds",
      image: "cumin",
      category: "seeds",
      price: 9900,
      origin: "India",
      ingredients: "Whole cumin seeds",
      short: "Toasty, earthy depth at the heart of everyday Indian cooking.",
      description:
        "Let cumin seeds sizzle briefly in warm oil before adding your other ingredients. Dry roast and grind for a finishing sprinkle over raita, chaats or roasted vegetables. A pantry essential for dal and rice.",
      featured: false,
    },
    {
      name: "Coriander Seeds",
      slug: "coriander-seeds",
      image: "coriander",
      category: "seeds",
      price: 5900,
      origin: "India",
      ingredients: "Whole coriander seeds",
      short: "Mellow citrus notes with a rounded, nutty aroma.",
      description:
        "Dry roast gently and grind fresh for fragrant curries and spice blends. Whole seeds also lend a subtle citrus character to pickles and marinades. Pair with cumin for a familiar, versatile foundation.",
      featured: false,
    },
    {
      name: "Dry Ginger",
      slug: "dry-ginger",
      image: "dry-ginger",
      category: "kerala-specialties",
      price: 11900,
      origin: "India",
      ingredients: "Dried ginger pieces",
      short: "Concentrated ginger warmth for tea and spice blends.",
      description:
        "Crush or grind dried ginger as needed for aromatic tea, baking or savoury spice mixtures. Its warming character differs from the brighter taste of fresh ginger. Start with a small quantity and adjust to taste.",
      featured: false,
    },
    {
      name: "Malabar Garam Masala",
      slug: "malabar-garam-masala",
      image: "spice-blend",
      category: "spice-blends",
      price: 12900,
      origin: "India",
      ingredients: "Coriander, cumin, black pepper, cinnamon, cloves, cardamom",
      short:
        "A warm, aromatic finishing blend for richly flavoured home cooking.",
      description:
        "Stir a small amount into curries or lentils towards the end of cooking to preserve its aroma. This illustrative blend combines earthy seeds with warming whole spices. The photograph shows ingredient inspiration, not final packaging.",
      featured: false,
    },
  ];
  for (const p of products) {
    const category = await db.category.findUniqueOrThrow({
      where: { slug: p.category },
    });
    const { price, image, category: _cat, short, ...data } = p;
    const sku = "CM-" + p.slug.toUpperCase();
    const product = await db.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        ...data,
        sku,
        categoryId: category.id,
        shortDescription: short,
        specifications:
          "Keep tightly sealed in a cool, dry place away from direct sunlight. Use a clean, dry spoon. Refer to the actual pack for batch number and best-before date.",
        images: {
          create: [
            {
              url: `/images/${image}.jpg`,
              alt: `${p.name} — illustrative ingredient photograph`,
              position: 0,
            },
          ],
        },
        variants: {
          create: [100, 250, 500, 1000].map((g) => ({
            sku: `${sku}-${g}`,
            label: g === 1000 ? "1 kg" : `${g} g`,
            weightGrams: g,
            price:
              Math.round((((price * g) / 100) * (g === 100 ? 1 : 0.94)) / 100) *
              100,
            stock: 30,
            active: true,
          })),
        },
      },
    });
    if (p.slug === "malabar-tamarind") {
      await db.productImage.updateMany({
        where: { productId: product.id, url: "/images/tamarind.jpg" },
        data: {
          url: "/images/malabar tamarind.jpg",
          alt: "Malabar Tamarind — illustrative ingredient photograph",
        },
      });
    }
  }
  console.log(
    "Seed complete: administrator and 12 illustrative products. Existing records were preserved.",
  );
}
main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : "Seed failed");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
