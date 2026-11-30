import { api, sameOrigin, rateLimit, boundedBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { uploadImage } from "@/lib/storage";
import { AppError } from "@/lib/errors";
export const POST = api(async (request) => {
  sameOrigin(request);
  const admin = await requireAdmin();
  await rateLimit(request, "upload", admin.id, 50);
  const bytes = await boundedBody(request, 6 * 1024 * 1024);
  const data = await new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": request.headers.get("content-type") || "" },
  }).formData();
  const file = data.get("file");
  if (!(file instanceof File)) throw new AppError(400, "Choose an image.");
  return { url: await uploadImage(file) };
});
