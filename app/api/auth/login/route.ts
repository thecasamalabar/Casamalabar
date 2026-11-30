import { compare, hash } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { api, sameOrigin, jsonBody, rateLimit } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/cart";
import { AppError } from "@/lib/errors";
const dummyHash = hash(randomBytes(32).toString("hex"), 12);
export const POST = api(async (request) => {
  sameOrigin(request);
  const data = loginSchema.parse(await jsonBody(request));
  await rateLimit(request, "login", data.email, 20);
  const user = await db.user.findUnique({ where: { email: data.email } });
  const valid = await compare(
    data.password,
    user?.passwordHash || (await dummyHash),
  );
  if (!user || !valid || !user.active)
    throw new AppError(401, "Email or password is incorrect.");
  await mergeGuestCart(user.id);
  await createSession(user.id);
  return { user: { id: user.id, name: user.name, role: user.role } };
});
