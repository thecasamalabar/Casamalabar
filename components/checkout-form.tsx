"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { request } from "@/lib/client";
import { useShop } from "./provider";
import { money } from "@/lib/money";
import type { CartData } from "@/lib/types";
export function CheckoutForm({ testMode }: { testMode: boolean }) {
  const { cart } = useShop();
  const [summary, setSummary] = useState<CartData>(cart);
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState("");
  useEffect(() => {
    setSummary(cart);
  }, [cart]);
  useEffect(() => {
    const existing =
      sessionStorage.getItem("cm_checkout_key") || crypto.randomUUID();
    setKey(existing);
    sessionStorage.setItem("cm_checkout_key", existing);
  }, []);
  async function apply() {
    try {
      const data = await request<CartData>(
        `/api/cart?promo=${encodeURIComponent(promo)}`,
      );
      setSummary(data);
      setApplied(promo);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    }
  }
  return (
    <form
      className="checkout-grid"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        const address = Object.fromEntries(new FormData(e.currentTarget));
        try {
          const result = await request<{ url: string }>("/api/checkout", {
            method: "POST",
            body: JSON.stringify({
              address,
              promo: applied,
              idempotencyKey: key,
            }),
          });
          sessionStorage.removeItem("cm_checkout_key");
          window.location.assign(result.url);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Please try again.");
          setBusy(false);
        }
      }}
    >
      <section>
        <h2>Where should we send it?</h2>
        <p>Delivery is available within India.</p>
        <div className="form-grid">
          {[
            ["name", "Full name", "text"],
            ["email", "Email address", "email"],
            ["phone", "Mobile number", "tel"],
            ["line1", "Street address", "text"],
            ["line2", "Apartment, landmark (optional)", "text"],
            ["city", "City", "text"],
            ["state", "State", "text"],
            ["pincode", "Pincode", "text"],
          ].map(([name, label, type]) => (
            <label
              key={name}
              className={name === "line1" || name === "line2" ? "span-2" : ""}
            >
              {label}
              <input
                type={type}
                name={name}
                required={name !== "line2"}
                maxLength={name === "pincode" ? 6 : 200}
                autoComplete={
                  name === "name"
                    ? "name"
                    : name === "email"
                      ? "email"
                      : name === "phone"
                        ? "tel"
                        : name === "line1"
                          ? "address-line1"
                          : name === "line2"
                            ? "address-line2"
                            : name === "city"
                              ? "address-level2"
                              : name === "state"
                                ? "address-level1"
                                : "postal-code"
                }
                pattern={
                  name === "pincode"
                    ? "[1-9][0-9]{5}"
                    : name === "phone"
                      ? "([+]91)?[6-9][0-9]{9}"
                      : undefined
                }
              />
            </label>
          ))}
          <input type="hidden" name="country" value="IN" />
        </div>
        <p className="muted">
          Your address is stored with your order so we can fulfil it.
        </p>
      </section>
      <aside className="summary">
        <h2>Your order</h2>
        {summary.items.map((i) => (
          <div className="summary-item" key={i.id}>
            <span>
              {i.variant.product.name}
              <small>
                {i.variant.label} × {i.quantity}
              </small>
            </span>
            <b>{money(i.variant.price * i.quantity)}</b>
          </div>
        ))}
        <div className="promo-input">
          <input
            aria-label="Offer code"
            value={promo}
            onChange={(e) => setPromo(e.target.value)}
            placeholder="Offer code"
          />
          <button type="button" onClick={apply}>
            Apply
          </button>
        </div>
        {applied && <small>Applied: {applied}</small>}
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{money(summary.subtotal)}</dd>
          </div>
          <div>
            <dt>Shipping</dt>
            <dd>{money(summary.shipping)}</dd>
          </div>
          <div>
            <dt>Discount</dt>
            <dd>−{money(summary.discount)}</dd>
          </div>
          <div className="total">
            <dt>Total</dt>
            <dd>{money(summary.total)}</dd>
          </div>
        </dl>
        {testMode && (
          <p className="notice">Test checkout · No money will be charged.</p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="button full"
          disabled={busy || !summary.items.length || !key}
        >
          {busy
            ? "Creating your order…"
            : testMode
              ? "Continue to test payment"
              : "Continue to secure payment"}
        </button>
        <small>
          By placing your order you agree to our{" "}
          <Link href="/terms">terms</Link>.
        </small>
      </aside>
    </form>
  );
}
