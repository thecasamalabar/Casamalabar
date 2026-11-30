import { createHmac, timingSafeEqual } from "node:crypto";
import { required } from "./config";
import { AppError } from "./errors";
export type RazorpayPayment = {
  id: string;
  order_id: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  amount: number;
  amount_refunded: number;
  currency: string;
  error_description?: string | null;
};
async function razorpay<T>(path: string, body?: object): Promise<T> {
  const auth = Buffer.from(
    `${required("RAZORPAY_API_KEY")}:${required("RAZORPAY_API_SECRET")}`,
  ).toString("base64");
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok)
    throw new AppError(502, "Payment provider is unavailable. Please retry.");
  return response.json() as Promise<T>;
}
export const createRazorpayOrder = (
  amount: number,
  currency: string,
  receipt: string,
  orderId: string,
) =>
  razorpay<{ id: string }>("/orders", {
    amount,
    currency,
    receipt,
    notes: { orderId },
  });
export const fetchRazorpayPayment = (id: string) =>
  razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(id)}`);
export const listRazorpayOrderPayments = (razorpayOrderId: string) =>
  razorpay<{ items: RazorpayPayment[] }>(
    `/orders/${encodeURIComponent(razorpayOrderId)}/payments`,
  ).then((r) => r.items);
export const captureRazorpayPayment = (p: RazorpayPayment) =>
  razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(p.id)}/capture`, {
    amount: p.amount,
    currency: p.currency,
  });
export const refundRazorpayPayment = (id: string) =>
  razorpay<{ id: string; status: string }>(
    `/payments/${encodeURIComponent(id)}/refund`,
    {},
  );
export function validRazorpaySignature(
  razorpayOrderId: string,
  paymentId: string,
  signature: string,
) {
  const expected = createHmac("sha256", required("RAZORPAY_API_SECRET"))
    .update(`${razorpayOrderId}|${paymentId}`)
    .digest("hex");
  return (
    signature.length === expected.length &&
    timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  );
}
