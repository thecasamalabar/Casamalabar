import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { AppError } from "./errors";
import { appUrl } from "./config";
import { hashToken } from "./auth";
export function sameOrigin(request: Request) {
  if (request.headers.get("origin") !== appUrl())
    throw new AppError(403, "Request origin is not allowed.");
}
export async function boundedBody(request: Request, limit: number) {
  if (Number(request.headers.get("content-length") || 0) > limit)
    throw new AppError(413, "Request is too large.");
  const reader = request.body?.getReader();
  let length = 0;
  const chunks: Uint8Array[] = [];
  if (!reader) throw new AppError(400, "Request body is missing.");
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new AppError(413, "Request is too large.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
export async function jsonBody(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new AppError(415, "Send JSON.");
  const bytes = await boundedBody(request, 65536);
  try {
    return JSON.parse(bytes.toString("utf8")) as unknown;
  } catch {
    throw new AppError(400, "Invalid JSON.");
  }
}
export function api(handler: (request: Request) => Promise<unknown>) {
  return async (request: Request) => {
    try {
      const result = await handler(request);
      if (result instanceof Response) return result;
      return NextResponse.json(result, {
        headers: { "Cache-Control": "no-store" },
      });
    } catch (e) {
      if (e instanceof AppError)
        return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError)
        return NextResponse.json(
          {
            error: e.issues
              .map((i) => `${i.path.join(".")}: ${i.message}`)
              .join("; "),
          },
          { status: 400 },
        );
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        ["P2002", "P2003"].includes(e.code)
      )
        return NextResponse.json(
          {
            error:
              e.code === "P2002"
                ? "This email, slug or SKU is already in use."
                : "This record is still in use or references an unavailable record.",
          },
          { status: 409 },
        );
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2025"
      )
        return NextResponse.json(
          { error: "Record not found." },
          { status: 404 },
        );
      console.error("Request failed", {
        type: e instanceof Error ? e.name : "Unknown",
      });
      return NextResponse.json(
        { error: "Something went wrong. Please try again." },
        { status: 500 },
      );
    }
  };
}
export async function rateLimit(
  request: Request,
  scope: string,
  identifier = "",
  limit = 20,
) {
  const ip =
    process.env.TRUST_PROXY === "true"
      ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown"
      : "shared";
  for (const subject of [ip, ...(identifier ? [identifier] : [])]) {
    const window = Math.floor(Date.now() / 600000);
    const key = hashToken(`${scope}:${subject}:${window}`);
    const record = await db.rateLimit.upsert({
      where: { key },
      create: { key, count: 1, expiresAt: new Date((window + 1) * 600000) },
      update: { count: { increment: 1 } },
    });
    if (record.count > limit)
      throw new AppError(429, "Too many attempts. Try again in 10 minutes.");
  }
}
