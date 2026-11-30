import { z } from "zod";
import { api, sameOrigin, jsonBody, rateLimit } from "@/lib/http";
import { emailSchema } from "@/lib/validation";
import { db } from "@/lib/db";
export const POST = api(async (request) => {
  sameOrigin(request);
  const { email } = z
    .object({ email: emailSchema })
    .parse(await jsonBody(request));
  await rateLimit(request, "newsletter", email, 10);
  await db.newsletterSubscriber.upsert({
    where: { email },
    create: { email },
    update: {},
  });
  return { ok: true };
});
