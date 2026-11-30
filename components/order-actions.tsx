"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { request } from "@/lib/client";
export function OrderActions({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function action(action: string) {
    if (
      action === "cancel" &&
      !confirm("Cancel this unpaid order and release the reserved stock?")
    )
      return;
    setBusy(true);
    try {
      const r = await request<{ url?: string }>(`/api/orders/${id}`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      if (r.url) window.location.assign(r.url);
      else router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="order-actions">
      <button className="button" disabled={busy} onClick={() => action("pay")}>
        Continue payment
      </button>
      <button
        className="button outline"
        disabled={busy}
        onClick={() => action("cancel")}
      >
        Cancel order
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export function MockPayment({ orderId }: { orderId: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function pay(success: boolean) {
    setBusy(true);
    try {
      const data = await request<{ url: string }>("/api/payments/mock", {
        method: "POST",
        body: JSON.stringify({ orderId, success }),
      });
      window.location.assign(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      setBusy(false);
    }
  }
  return (
    <>
      <p className="notice">
        Development simulation only. No card details are collected and no money
        moves.
      </p>
      <button className="button full" disabled={busy} onClick={() => pay(true)}>
        Simulate successful payment
      </button>
      <button
        className="button outline full"
        disabled={busy}
        onClick={() => pay(false)}
      >
        Simulate failed payment
      </button>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </>
  );
}
