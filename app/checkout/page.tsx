import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { CheckoutForm } from "@/components/checkout-form";
export const metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};
export default async function Checkout() {
  if (!(await currentUser())) redirect("/login?next=/checkout");
  return (
    <main id="main" className="container page-space">
      <div className="page-title">
        <p className="eyebrow">ONE STEP CLOSER TO YOUR KITCHEN</p>
        <h1>
          The final <em>ingredients.</em>
        </h1>
      </div>
      <CheckoutForm
        testMode={(process.env.PAYMENT_PROVIDER || "mock") === "mock"}
      />
    </main>
  );
}
