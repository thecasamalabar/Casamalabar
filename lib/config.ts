export function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}
export function appUrl() {
  return new URL(process.env.APP_URL || "http://localhost:3000").origin;
}
export function paymentProvider() {
  const provider = (process.env.PAYMENT_PROVIDER || "mock").toLowerCase();
  if (!["mock", "stripe", "razorpay"].includes(provider))
    throw new Error("Unsupported payment provider");
  if (provider === "mock" && process.env.NODE_ENV === "production")
    throw new Error("Mock payment is disabled in production");
  return provider;
}
export function storageOrigin() {
  return process.env.STORAGE_PUBLIC_URL
    ? new URL(process.env.STORAGE_PUBLIC_URL).origin
    : null;
}
