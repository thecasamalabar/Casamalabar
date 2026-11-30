"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Users,
  Boxes,
  ArrowUpRight,
} from "lucide-react";
import { LogoutButton } from "./profile";
import { BrandMark } from "./brand-mark";
const links = [
  ["/admin", "Overview", LayoutDashboard],
  ["/admin/products", "Products", Package],
  ["/admin/categories", "Categories", Layers],
  ["/admin/orders", "Orders", ShoppingBag],
  ["/admin/customers", "Customers", Users],
  ["/admin/inventory", "Inventory", Boxes],
] as const;
export function AdminShell({
  children,
  name,
}: {
  children: React.ReactNode;
  name: string;
}) {
  const path = usePathname();
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand has-logo" href="/admin">
          <BrandMark />
          <span className="brand-text">
            casa<span>malabar</span>
            <small>STORE MANAGEMENT</small>
          </span>
        </Link>
        <nav aria-label="Admin navigation">
          {links.map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              className={
                path === href ||
                (href !== "/admin" && path.startsWith(href + "/"))
                  ? "active"
                  : ""
              }
            >
              <Icon size={19} />
              {label}
            </Link>
          ))}
        </nav>
        <Link className="store-link" href="/">
          Visit storefront <ArrowUpRight size={18} />
        </Link>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <span>
            Casamalabar /{" "}
            {links.find(
              ([href]) => href !== "/admin" && path.startsWith(href),
            )?.[1] || "Overview"}
          </span>
          <div>
            <span>{name}</span>
            <LogoutButton />
          </div>
        </header>
        <main id="main" className="admin-main">
          {children}
        </main>
      </div>
    </div>
  );
}
