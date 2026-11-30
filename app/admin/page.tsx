import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { money } from "@/lib/money";
export default async function Dashboard() {
  await requireAdmin();
  const since = new Date();
  since.setUTCDate(1);
  since.setUTCMonth(since.getUTCMonth() - 5);
  const [
    sales,
    orders,
    products,
    customers,
    pending,
    low,
    recent,
    recentCustomers,
    monthly,
  ] = await Promise.all([
    db.payment.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
    db.order.count(),
    db.product.count(),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.order.count({ where: { status: "PENDING" } }),
    db.productVariant.count({ where: { active: true, stock: { lte: 10 } } }),
    db.order.findMany({
      include: { user: { select: { name: true } }, payment: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    db.user.findMany({
      where: { role: "CUSTOMER" },
      select: { id: true, name: true, email: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.payment.findMany({
      where: { status: "PAID", createdAt: { gte: since } },
      select: { amount: true, createdAt: true },
    }),
  ]);
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(
      Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + i, 1),
    );
    return {
      label: d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }),
      value: monthly
        .filter(
          (p) =>
            p.createdAt.getUTCMonth() === d.getUTCMonth() &&
            p.createdAt.getUTCFullYear() === d.getUTCFullYear(),
        )
        .reduce((s, p) => s + p.amount, 0),
    };
  });
  const max = Math.max(1, ...months.map((m) => m.value));
  return (
    <>
      <div className="admin-heading">
        <div>
          <p className="eyebrow">STORE OVERVIEW</p>
          <h1>A good day for flavour.</h1>
          <p>Your store, at a glance.</p>
        </div>
        <Link className="button" href="/admin/products/new">
          + Add product
        </Link>
      </div>
      <div className="stat-grid">
        {[
          ["Total sales", money(sales._sum.amount || 0)],
          ["Orders", orders],
          ["Products", products],
          ["Customers", customers],
          ["Pending orders", pending],
          ["Low-stock packs", low],
        ].map(([label, value]) => (
          <div className="stat-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <h2>Sales overview</h2>
          <p className="muted">Paid orders · Last six months · INR</p>
          <div
            className="sales-chart"
            role="img"
            aria-label={months
              .map((m) => `${m.label}: ${money(m.value)}`)
              .join("; ")}
          >
            {months.map((m) => (
              <div key={m.label}>
                <span>{money(m.value)}</span>
                <div className="chart-track">
                  <div
                    style={{ height: `${Math.max(2, (m.value / max) * 100)}%` }}
                  />
                </div>
                <b>{m.label}</b>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <h2>Recent customers</h2>
          {recentCustomers.map((c) => (
            <Link
              className="recent-customer"
              key={c.id}
              href={`/admin/customers/${c.id}`}
            >
              <span className="avatar">{c.name.slice(0, 1)}</span>
              <div>
                <b>{c.name}</b>
                <small>{c.email}</small>
              </div>
            </Link>
          ))}
          {!recentCustomers.length && <p>No customers yet.</p>}
        </section>
      </div>
      <section className="panel">
        <div className="section-heading">
          <h2>Recent orders</h2>
          <Link href="/admin/orders" className="text-link">
            View all orders →
          </Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/admin/orders/${o.id}`}>{o.number}</Link>
                  </td>
                  <td>{o.user.name}</td>
                  <td>
                    <span className="badge">{o.status}</span>
                  </td>
                  <td>{o.payment?.status}</td>
                  <td>{money(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!recent.length && (
            <p className="empty">Your first order will appear here.</p>
          )}
        </div>
      </section>
    </>
  );
}
