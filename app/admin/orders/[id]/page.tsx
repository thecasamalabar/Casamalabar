import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { orderInclude } from "@/lib/orders";
import { OrderDetail } from "@/components/order-detail";
import { AdminOrderControls } from "@/components/admin-order-controls";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const order = await db.order.findUnique({
    where: { id: (await params).id },
    include: orderInclude,
  });
  if (!order) notFound();
  return (
    <>
      <Link className="text-link" href="/admin/orders">
        ← Orders
      </Link>
      <div className="admin-heading">
        <h1>{order.number}</h1>
      </div>
      <section className="panel">
        <OrderDetail order={order} />
      </section>
      {order.payment && (
        <section className="panel">
          <h2>Payment</h2>
          <dl>
            <div>
              <dt>Provider</dt>
              <dd>{order.payment.provider}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <span className="badge">{order.payment.status}</span>
              </dd>
            </div>
            <div>
              <dt>Transaction ID</dt>
              <dd>{order.payment.transactionId || "—"}</dd>
            </div>
            <div>
              <dt>Provider order ID</dt>
              <dd>{order.payment.providerId || "—"}</dd>
            </div>
            {order.payment.failureReason && (
              <div>
                <dt>Failure reason</dt>
                <dd>{order.payment.failureReason}</dd>
              </div>
            )}
          </dl>
        </section>
      )}
      <AdminOrderControls
        id={order.id}
        status={order.status}
        tracking={order.trackingNumber}
        paid={order.payment?.status === "PAID"}
      />
    </>
  );
}
