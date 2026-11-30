"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { request } from "@/lib/client";
import { useShop } from "./provider";
export function AdminOrderControls({
  id,
  status,
  tracking,
  paid,
}: {
  id: string;
  status: string;
  tracking: string;
  paid: boolean;
}) {
  const [next, setNext] = useState(status);
  const [number, setNumber] = useState(tracking);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { notify } = useShop();
  async function submit(refund = false) {
    if (
      !confirm(
        refund
          ? "Refund the full payment and cancel this unshipped order?"
          : `Update order to ${next}?`,
      )
    )
      return;
    setBusy(true);
    try {
      await request(`/api/admin/orders/${id}`, {
        method: refund ? "POST" : "PATCH",
        body: JSON.stringify(
          refund
            ? { action: "refund" }
            : { status: next, trackingNumber: number },
        ),
      });
      notify(refund ? "Payment refunded and stock restored" : "Order updated");
      router.refresh();
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Manage order</h2>
      <div className="form-grid">
        <label>
          Status
          <select value={next} onChange={(e) => setNext(e.target.value)}>
            {[
              "PENDING",
              "CONFIRMED",
              "PROCESSING",
              "SHIPPED",
              "DELIVERED",
              "CANCELLED",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Tracking reference
          <input
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            maxLength={150}
          />
        </label>
      </div>
      <p className="muted">
        Payment status is verified by the payment provider. Refunds update
        payment status and restore stock.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button className="button" disabled={busy} onClick={() => submit()}>
          Update order
        </button>
        {paid && ["CONFIRMED", "PROCESSING"].includes(status) && (
          <button
            className="button outline"
            disabled={busy}
            onClick={() => submit(true)}
          >
            Refund & cancel
          </button>
        )}
      </div>
    </section>
  );
}
export function CustomerToggle({
  id,
  active,
}: {
  id: string;
  active: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { notify } = useShop();
  return (
    <button
      className="button outline"
      disabled={busy}
      onClick={async () => {
        if (!confirm(`${active ? "Disable" : "Enable"} this customer account?`))
          return;
        setBusy(true);
        try {
          await request(`/api/admin/customers/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ active: !active }),
          });
          notify("Customer updated");
          router.refresh();
        } catch (e) {
          notify(e instanceof Error ? e.message : "Unable to update.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {active ? "Disable account" : "Enable account"}
    </button>
  );
}
