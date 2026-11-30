import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/money";
export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requireUser();
  const page = Math.max(
    1,
    Math.min(10000, Math.floor(Number((await searchParams).page) || 1)),
  );
  const where = { userId: user.id };
  const [orders, count] = await Promise.all([
    db.order.findMany({
      where,
      include: { payment: true, items: true },
      orderBy: { createdAt: "desc" },
      take: 10,
      skip: (page - 1) * 10,
    }),
    db.order.count({ where }),
  ]);
  return (
    <main id="main" className="container page-space">
      <div className="page-title">
        <p className="eyebrow">FROM OUR PANTRY TO YOURS</p>
        <h1>
          Your <em>orders.</em>
        </h1>
      </div>
      {!orders.length ? (
        <div className="empty">
          <p>No orders yet.</p>
          <Link className="button" href="/products">
            Explore spices
          </Link>
        </div>
      ) : (
        orders.map((o) => (
          <Link
            className="order-card"
            key={o.id}
            href={`/account/orders/${o.id}`}
          >
            <div>
              <b>{o.number}</b>
              <small>
                {o.createdAt.toLocaleDateString("en-IN")} ·{" "}
                {o.items.reduce((s, i) => s + i.quantity, 0)} packs
              </small>
            </div>
            <span className="badge">{o.status}</span>
            <span>{o.payment?.status}</span>
            <b>{money(o.total)}</b>
            <span>View order →</span>
          </Link>
        ))
      )}
      <nav className="pagination">
        {page > 1 && <Link href={`?page=${page - 1}`}>Previous</Link>}
        <span>Page {page}</span>
        {page * 10 < count && <Link href={`?page=${page + 1}`}>Next</Link>}
      </nav>
    </main>
  );
}
