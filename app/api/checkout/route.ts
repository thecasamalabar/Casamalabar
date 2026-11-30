import { api, sameOrigin, jsonBody, rateLimit } from "@/lib/http";
import { checkoutSchema } from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { createOrder } from "@/lib/orders";
import { paymentProvider } from "@/lib/config";
import { startPayment } from "@/lib/payments";
export const POST = api(async (request) => {
  sameOrigin(request);
  const user = await requireUser();
  await rateLimit(request, "checkout", user.id, 30);
  const data = checkoutSchema.parse(await jsonBody(request));
  const order = await createOrder(user.id, data, paymentProvider());
  return startPayment(order.id);
});
