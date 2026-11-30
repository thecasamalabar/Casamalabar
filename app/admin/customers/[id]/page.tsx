import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin, safeUserSelect } from "@/lib/auth";
import { db } from "@/lib/db";
import { CustomerToggle } from "@/components/admin-order-controls";
import { money } from "@/lib/money";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const user = await db.user.findUnique({
    where: { id: (await params).id },
    select: {
      ...safeUserSelect,
      orders: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { payment: true },
      },
    },
  });
  if (!user || user.role !== "CUSTOMER") notFound();
  return (
    <>
      <Link className="text-link" href="/admin/customers">
        ← Customers
      </Link>
      <div className="admin-heading">
        <div>
          <h1>{user.name}</h1>
          <p>{user.email}</p>
          <small>
            Joined {user.createdAt.toLocaleDateString("en-IN")} ·{" "}
            {user.active ? "Active" : "Disabled"}
          </small>
        </div>
        <CustomerToggle id={user.id} active={user.active} />
      </div>
      <section className="panel">
        <h2>Recent customer orders</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {user.orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/admin/orders/${o.id}`}>{o.number}</Link>
                  </td>
                  <td>{o.createdAt.toLocaleDateString("en-IN")}</td>
                  <td>{o.status}</td>
                  <td>{o.payment?.status}</td>
                  <td>{money(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!user.orders.length && <p>No orders yet.</p>}
        </div>
      </section>
    </>
  );
}
