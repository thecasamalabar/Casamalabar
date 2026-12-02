import Image from "next/image";
import Link from "next/link";
import { money } from "@/lib/money";
import type { StoreProduct } from "@/lib/types";
import { QuickAdd } from "./product-controls";
export function ProductCard({ product }: { product: StoreProduct }) {
  const variant =
    product.variants.find((v) => v.stock > 0) || product.variants[0];
  const image = product.images[0];
  const imageUrl =
    product.slug === "malabar-tamarind"
      ? "/images/malabar%20tamarind.jpg"
      : image?.url;
  return (
    <article className="product-card">
      <Link className="product-image" href={`/products/${product.slug}`}>
        {imageUrl && (
          <Image
            src={imageUrl}
            alt={
              product.slug === "malabar-tamarind"
                ? "Malabar Tamarind"
                : image?.alt || product.name
            }
            fill
            sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 25vw"
          />
        )}
        {product.featured && <span className="tag">THE PANTRY EDIT</span>}
      </Link>
      {product.images[0]?.url === "/images/cinnamon.jpg" && (
        <small className="photo-credit">
          <Link href="/credits#cinnamon">
            Photo: Luc Viatour · CC BY-SA 3.0
          </Link>
        </small>
      )}
      <div className="product-meta">
        <span>{product.category.name}</span>
        <span>{variant?.label}</span>
      </div>
      <Link href={`/products/${product.slug}`}>
        <h3>{product.name}</h3>
      </Link>
      <p>{product.shortDescription}</p>
      <div className="product-price">
        <div>
          {variant ? money(variant.price) : "Unavailable"}{" "}
          {variant?.compareAtPrice && <s>{money(variant.compareAtPrice)}</s>}
        </div>
        <QuickAdd variant={variant} />
      </div>
    </article>
  );
}
