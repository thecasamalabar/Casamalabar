"use client";
import Image from "next/image";
import { useState } from "react";
export function Gallery({
  images,
}: {
  images: { url: string; alt: string }[];
}) {
  const [selected, setSelected] = useState(0);
  if (!images.length) return null;
  return (
    <div>
      <div className="detail-image">
        <Image
          src={images[selected].url}
          alt={images[selected].alt}
          fill
          priority
          sizes="(max-width: 760px) 100vw, 50vw"
        />
      </div>
      {images[selected].url === "/images/cinnamon.jpg" && (
        <small className="photo-credit">
          <a href="/credits#cinnamon">Photo: Luc Viatour · CC BY-SA 3.0</a>
        </small>
      )}
      {images.length > 1 && (
        <div className="thumbnails">
          {images.map((i, n) => (
            <button
              key={i.url + n}
              onClick={() => setSelected(n)}
              aria-label={`View ${i.alt}`}
              aria-pressed={n === selected}
            >
              <Image src={i.url} alt={i.alt} width={80} height={80} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
