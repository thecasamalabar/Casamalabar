"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { request } from "@/lib/client";
import { useState } from "react";
import { BrandMark } from "./brand-mark";
export function Newsletter() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="newsletter"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        try {
          await request("/api/newsletter", {
            method: "POST",
            body: JSON.stringify({ email: new FormData(form).get("email") }),
          });
          setMessage("You’re on the list. Thank you.");
          form.reset();
        } catch (e) {
          setMessage(e instanceof Error ? e.message : "Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="newsletter-email">
        Stories, recipes & a little inspiration.
      </label>
      <div>
        <input
          id="newsletter-email"
          type="email"
          name="email"
          placeholder="Your email address"
          required
          maxLength={254}
        />
        <button disabled={busy} aria-label="Subscribe">
          {busy ? "…" : "Join us →"}
        </button>
      </div>
      <small>
        By subscribing, you agree to our{" "}
        <Link href="/privacy">privacy policy</Link>.
      </small>
      <p role="status">{message}</p>
    </form>
  );
}
export function Footer() {
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  return (
    <footer>
      <div className="container footer-grid">
        <div>
          <Link className="brand has-logo" href="/">
            <BrandMark />
            <span className="brand-text">
              casa<span>malabar</span>
              <small>ROOTED IN FLAVOUR.</small>
            </span>
          </Link>
          <p>
            Authentic Kerala spices, carefully sourced
            <br />
            and packed for modern kitchens.
          </p>
        </div>
        <div>
          <h3>Explore</h3>
          <Link href="/products">The spice collection</Link>
          <Link href="/about">Our story</Link>
          <Link href="/contact">Contact us</Link>
          <Link href="/account/orders">Your orders</Link>
          <Link href="/shipping">Shipping & returns</Link>
        </div>
        <Newsletter />
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Casamalabar</span>
        <div>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/credits">Photography credits</Link>
        </div>
        <span>From our roots to your recipes.</span>
      </div>
    </footer>
  );
}
