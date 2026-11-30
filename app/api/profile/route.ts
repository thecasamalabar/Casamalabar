import { z } from "zod";
import { api, sameOrigin, jsonBody } from "@/lib/http";
import { requireUser, safeUserSelect } from "@/lib/auth";
import { db } from "@/lib/db";
export const PATCH = api(async (request) => {
  sameOrigin(request);
  const user = await requireUser();
  const data = z
    .object({ name: z.string().trim().min(2).max(100) })
    .parse(await jsonBody(request));
  return db.user.update({
    where: { id: user.id },
    data,
    select: safeUserSelect,
  });
});
