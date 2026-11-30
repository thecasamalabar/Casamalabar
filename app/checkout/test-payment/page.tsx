import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { MockPayment } from "@/components/order-actions";
import { money } from "@/lib/money";
export default async function TestPayment({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.PAYMENT_PROVIDER === "stripe"
  )
    notFound();
  const user = await currentUser();
  if (!user) redirect("/login");
  const order = await db.order.findFirst({
    where: { id: (await searchParams).order || "", userId: user.id },
    include: { payment: true },
  });
  if (!order || order.payment?.provider !== "mock") notFound();
  return (
    <main id="main" className="auth-page">
      <div className="form-card">
        <p className="eyebrow">TEST PAYMENT</p>
        <h1>{money(order.total)}</h1>
        <p>{order.number}</p>
        <MockPayment orderId={order.id} />
      </div>
    </main>
  );
}
