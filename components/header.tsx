"use client";
import Link from "next/link";
import { useState } from "react";
import { ShoppingBag, UserRound, Search, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useShop } from "./provider";
import { BrandMark } from "./brand-mark";
export function Header() {
  const [open, setOpen] = useState(false);
  const { cart, user } = useShop();
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  return (
    <>
      <div className="announcement">
        We’ll be serving you soon.{" "}
        <span>A little Kerala is on its way</span>
      </div>
      <header className="header">
        <div className="container nav">
          <Link
            className="brand has-logo"
            href="/"
            aria-label="Casamalabar home"
          >
            <BrandMark />
            <span className="brand-text">
              casa<span>malabar</span>
              <small>THE SPICE COLLECTION</small>
            </span>
          </Link>
          <nav
            className={open ? "navigation open" : "navigation"}
            aria-label="Main navigation"
          >
            <Link
              href="/products"
              onClick={() => setOpen(false)}
              aria-current={path.startsWith("/products") ? "page" : undefined}
            >
              Shop all spices
            </Link>
            <Link
              href="/categories"
              onClick={() => setOpen(false)}
              aria-current={path.startsWith("/categories") ? "page" : undefined}
            >
              Collections
            </Link>
            <Link
              href="/about"
              onClick={() => setOpen(false)}
              aria-current={path === "/about" ? "page" : undefined}
            >
              Our story
            </Link>
            <Link
              href="/quality"
              onClick={() => setOpen(false)}
              aria-current={path === "/quality" ? "page" : undefined}
            >
              Our approach
            </Link>
            <Link
              href="/contact"
              onClick={() => setOpen(false)}
              aria-current={path === "/contact" ? "page" : undefined}
            >
              Contact us
            </Link>
          </nav>
          <div className="nav-actions">
            <Link href="/products#search" aria-label="Search spices">
              <Search size={20} />
            </Link>
            <Link href={user ? "/account" : "/login"} aria-label="Your account">
              <UserRound size={20} />
            </Link>
            <Link
              className="bag"
              href="/cart"
              aria-label={`Basket, ${cart.items.reduce((s, i) => s + i.quantity, 0)} items`}
            >
              <ShoppingBag size={20} />
              <span>{cart.items.reduce((s, i) => s + i.quantity, 0)}</span>
            </Link>
            <button
              className="mobile-menu"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label="Toggle navigation"
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
