import { hash } from "bcryptjs";
import { api, sameOrigin, jsonBody, rateLimit } from "@/lib/http";
import { registerSchema } from "@/lib/validation";
import { db } from "@/lib/db";
import { createSession, safeUserSelect } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/cart";
export const POST = api(async (request) => {
  sameOrigin(request);
  const data = registerSchema.parse(await jsonBody(request));
  await rateLimit(request, "register", data.email, 10);
  const { password, ...profile } = data;
  const user = await db.user.create({
    data: { ...profile, passwordHash: await hash(password, 12) },
    select: safeUserSelect,
  });
  await mergeGuestCart(user.id);
  await createSession(user.id);
  return { user };
});
