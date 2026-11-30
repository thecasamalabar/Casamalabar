"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { request } from "@/lib/client";
import { Trash2, ArrowRight } from "lucide-react";
import { useShop } from "@/components/provider";
import { money } from "@/lib/money";
export default function Cart() {
  const { cart, setQuantity, notify, refresh } = useShop();
  const [busy, setBusy] = useState(false);
  async function change(id: string, n: number) {
    setBusy(true);
    try {
      await setQuantity(id, n);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main" className="container page-space">
      <div className="page-title">
        <p className="eyebrow">A LITTLE SOMETHING FOR YOUR KITCHEN</p>
        <h1>
          Your <em>basket.</em>
        </h1>
      </div>
      {!cart.items.length ? (
        <div className="empty">
          <h2>There’s room for something delicious.</h2>
          <p>Your basket is empty.</p>
          <Link className="button" href="/products">
            Explore the collection
          </Link>
        </div>
      ) : (
        <div className="checkout-grid">
          <div className="cart-list">
            {cart.items.map((i) => (
              <article className="cart-item" key={i.id}>
                <Link
                  href={`/products/${i.variant.product.slug}`}
                  className="cart-image"
                >
                  {i.variant.product.images[0] && (
                    <Image
                      src={i.variant.product.images[0].url}
                      alt={i.variant.product.name}
                      fill
                      sizes="100px"
                    />
                  )}
                </Link>
                <div>
                  <Link href={`/products/${i.variant.product.slug}`}>
                    <h3>{i.variant.product.name}</h3>
                  </Link>
                  <select
                    aria-label={`Pack for ${i.variant.product.name}`}
                    value={i.variantId}
                    disabled={busy}
                    onChange={async (e) => {
                      setBusy(true);
                      try {
                        await request("/api/cart", {
                          method: "PATCH",
                          body: JSON.stringify({
                            variantId: i.variantId,
                            newVariantId: e.target.value,
                          }),
                        });
                        await refresh();
                      } catch (e) {
                        notify(
                          e instanceof Error
                            ? e.message
                            : "Unable to change pack.",
                        );
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    {i.variant.product.variants.map((v) => (
                      <option key={v.id} value={v.id} disabled={!v.stock}>
                        {v.label}
                        {!v.stock ? " — sold out" : ""}
                      </option>
                    ))}
                  </select>
                  <small>
                    <Link href={`/products/${i.variant.product.slug}`}>
                      Choose another pack
                    </Link>
                  </small>
                  <strong>{money(i.variant.price)}</strong>
                </div>
                <label>
                  Qty
                  <input
                    aria-label={`Quantity for ${i.variant.product.name}`}
                    type="number"
                    min={1}
                    max={Math.min(99, i.variant.stock)}
                    value={i.quantity}
                    disabled={busy}
                    onChange={(e) =>
                      change(i.variantId, Number(e.target.value))
                    }
                  />
                </label>
                <b>{money(i.variant.price * i.quantity)}</b>
                <button
                  aria-label={`Remove ${i.variant.product.name}`}
                  disabled={busy}
                  onClick={() => change(i.variantId, 0)}
                >
                  <Trash2 size={18} />
                </button>
              </article>
            ))}
            <Link className="text-link" href="/products">
              ← Keep exploring
            </Link>
          </div>
          <aside className="summary">
            <h2>Basket summary</h2>
            <dl>
              <div>
                <dt>Subtotal</dt>
                <dd>{money(cart.subtotal)}</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd>
                  {cart.shipping ? money(cart.shipping) : "Complimentary"}
                </dd>
              </div>
              <div className="total">
                <dt>Total</dt>
                <dd>{money(cart.total)}</dd>
              </div>
            </dl>
            <Link className="button full" href="/checkout">
              Continue to checkout <ArrowRight size={18} />
            </Link>
            <p>Offer codes can be applied at checkout.</p>
          </aside>
        </div>
      )}
    </main>
  );
}
