import { cookies } from "next/headers";
import { randomBytes, createHmac } from "node:crypto";
import { db } from "./db";
import { required } from "./config";
import { AppError, assertAdmin } from "./errors";
export const SESSION_COOKIE = "cm_session";
export const GUEST_COOKIE = "cm_cart";
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
export function hashToken(value: string) {
  const secret = required("AUTH_SECRET");
  if (secret.length < 32)
    throw new Error("AUTH_SECRET must be at least 32 characters");
  return createHmac("sha256", secret).update(value).digest("hex");
}
export const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
} as const;
export async function currentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: safeUserSelect } },
  });
  return session && session.expiresAt > new Date() && session.user.active
    ? session.user
    : null;
}
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new AppError(401, "Please sign in.");
  return user;
}
export async function requireAdmin() {
  const user = await currentUser();
  assertAdmin(user);
  return user!;
}
export async function createSession(userId: string) {
  const jar = await cookies();
  const old = jar.get(SESSION_COOKIE)?.value;
  if (old)
    await db.session.deleteMany({ where: { tokenHash: hashToken(old) } });
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 86400000);
  await db.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt },
  });
  jar.set(SESSION_COOKIE, token, { ...cookieOptions, expires: expiresAt });
}
export async function logout() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token)
    await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}
