import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { orderInclude } from "@/lib/orders";
import { OrderDetail } from "@/components/order-detail";
import { OrderActions } from "@/components/order-actions";
export default async function Order({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const order = await db.order.findFirst({
    where: { id: (await params).id, userId: user.id },
    include: orderInclude,
  });
  if (!order) notFound();
  return (
    <main id="main" className="container page-space">
      <Link className="text-link" href="/account/orders">
        ← Your orders
      </Link>
      <div className="page-title">
        <p className="eyebrow">ORDER DETAILS</p>
        <h1>{order.number}</h1>
      </div>
      <OrderDetail order={order} />
      {order.status === "PENDING" && order.payment?.status === "PENDING" && (
        <OrderActions id={order.id} />
      )}
      <p className="muted">
        Payment status updates after confirmation from the payment provider.
        Refresh this page if your payment has just completed.
      </p>
    </main>
  );
}
