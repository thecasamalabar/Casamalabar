import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { RazorpayPayment } from "@/components/razorpay-payment";
import { money } from "@/lib/money";
export const metadata = {
  title: "Secure payment",
  robots: { index: false, follow: false },
};
export default async function RazorpayCheckout({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const order = await db.order.findFirst({
    where: { id: (await searchParams).order || "", userId: user.id },
    include: { payment: true, address: true },
  });
  if (
    !order ||
    order.payment?.provider !== "razorpay" ||
    !order.payment.providerId
  )
    notFound();
  if (order.status !== "PENDING" || order.payment.status !== "PENDING")
    redirect(`/account/orders/${order.id}`);
  return (
    <main id="main" className="auth-page">
      <div className="form-card">
        <p className="eyebrow">SECURE PAYMENT</p>
        <h1>{money(order.total)}</h1>
        <p>{order.number}</p>
        <RazorpayPayment
          keyId={process.env.RAZORPAY_API_KEY || ""}
          orderId={order.id}
          razorpayOrderId={order.payment.providerId}
          amount={order.total}
          currency={order.currency}
          number={order.number}
          prefill={{
            name: order.address.name,
            email: order.address.email,
            contact: order.address.phone,
          }}
        />
      </div>
    </main>
  );
}
