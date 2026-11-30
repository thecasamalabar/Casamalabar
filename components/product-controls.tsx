"use client";
import { useState } from "react";
import { Plus, Check, ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useShop } from "./provider";
import { money } from "@/lib/money";
type Variant = {
  id: string;
  label: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  sku?: string;
};
export function QuickAdd({ variant }: { variant?: Variant }) {
  const { add, notify } = useShop();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="quick-add"
      disabled={!variant?.stock || busy}
      aria-label={
        variant?.stock ? `Add ${variant.label} to basket` : "Out of stock"
      }
      onClick={async () => {
        if (!variant) return;
        setBusy(true);
        try {
          await add(variant.id);
        } catch (e) {
          notify(e instanceof Error ? e.message : "Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Check size={18} /> : <Plus size={18} />}
    </button>
  );
}
export function ProductControls({ variants }: { variants: Variant[] }) {
  const [selected, setSelected] = useState(
    variants.find((v) => v.stock > 0)?.id || variants[0]?.id,
  );
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const { add, notify } = useShop();
  const router = useRouter();
  const v = variants.find((x) => x.id === selected);
  if (!v) return <p>This product is currently unavailable.</p>;
  async function submit(buy = false) {
    if (!v) return;
    setBusy(true);
    try {
      await add(v.id, quantity);
      if (buy) router.push("/checkout");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="product-controls">
      <div className="detail-price">
        {money(v.price)} {v.compareAtPrice && <s>{money(v.compareAtPrice)}</s>}
      </div>
      <small>
        Inclusive of applicable taxes. Shipping calculated at checkout.
      </small>
      <fieldset>
        <legend>Choose your pack</legend>
        <div className="pack-options">
          {variants.map((x) => (
            <button
              key={x.id}
              className={x.id === selected ? "selected" : ""}
              onClick={() => {
                setSelected(x.id);
                setQuantity(1);
              }}
              aria-pressed={x.id === selected}
            >
              {x.label}
            </button>
          ))}
        </div>
      </fieldset>
      <p className={v.stock ? "stock" : "muted"}>
        {v.stock
          ? `${v.stock > 10 ? "In stock" : `Only ${v.stock} left`} · Ready for your pantry`
          : "Temporarily out of stock"}
      </p>
      <div className="buy-row">
        <label className="quantity-label">
          Qty
          <input
            aria-label="Quantity"
            type="number"
            value={quantity}
            min={1}
            max={Math.min(99, v.stock)}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
        </label>
        <button
          className="button"
          disabled={busy || !v.stock || quantity < 1 || quantity > v.stock}
          onClick={() => submit()}
        >
          <ShoppingBag size={18} /> {busy ? "Adding…" : "Add to basket"}
        </button>
      </div>
      <button
        className="button outline full"
        disabled={busy || !v.stock || quantity < 1 || quantity > v.stock}
        onClick={() => submit(true)}
      >
        Buy now
      </button>
      <small>SKU: {v.sku}</small>
    </div>
  );
}
