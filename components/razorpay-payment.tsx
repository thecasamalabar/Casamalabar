"use client";
import { useState, useEffect, useRef } from "react";
import { request } from "@/lib/client";
type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};
type RazorpayFailure = { error: { metadata?: { payment_id?: string } } };
type RazorpayInstance = {
  open: () => void;
  close: () => void;
  on: (event: "payment.failed", fn: (r: RazorpayFailure) => void) => void;
};
declare global {
  interface Window {
    Razorpay?: new (options: object) => RazorpayInstance;
  }
}
function loadScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Unable to load payment window."));
    document.body.appendChild(script);
  });
}
export function RazorpayPayment({
  keyId,
  orderId,
  razorpayOrderId,
  amount,
  currency,
  number,
  prefill,
}: {
  keyId: string;
  orderId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  number: string;
  prefill: { name: string; email: string; contact: string };
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const settled = useRef(false);
  async function confirm(paymentId: string, signature?: string) {
    settled.current = true;
    setBusy(true);
    try {
      const data = await request<{ url: string }>("/api/payments/razorpay", {
        method: "POST",
        body: JSON.stringify({ orderId, paymentId, signature }),
      });
      window.location.assign(data.url);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Payment could not be confirmed. Check the order status.",
      );
      setBusy(false);
    }
  }
  async function open() {
    setError("");
    setBusy(true);
    try {
      await loadScript();
      const rzp = new window.Razorpay!({
        key: keyId,
        amount,
        currency,
        order_id: razorpayOrderId,
        name: "Casamalabar",
        description: `Order ${number}`,
        prefill,
        handler: (r: RazorpayResponse) =>
          confirm(r.razorpay_payment_id, r.razorpay_signature),
        modal: {
          ondismiss: () => {
            if (!settled.current)
              window.location.assign(
                `/account/orders/${orderId}?payment=cancelled`,
              );
          },
        },
      });
      rzp.on("payment.failed", (r) => {
        const paymentId = r.error.metadata?.payment_id;
        if (!paymentId) return;
        rzp.close();
        confirm(paymentId);
      });
      rzp.open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    open();
    // Open the payment window once on arrival.
  }, []);
  return (
    <>
      <button className="button full" disabled={busy} onClick={open}>
        {busy ? "Opening secure payment…" : "Pay now"}
      </button>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </>
  );
}
