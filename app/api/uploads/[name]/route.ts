import { readFile } from "node:fs/promises";
import path from "node:path";
import { api } from "@/lib/http";
import { AppError } from "@/lib/errors";
export const GET = api(async (request) => {
  const name = new URL(request.url).pathname.split("/").pop()!;
  if (!/^[a-f0-9-]{36}\.webp$/.test(name))
    throw new AppError(404, "Image not found.");
  try {
    const bytes = await readFile(
      /* turbopackIgnore: true */ path.join(
        /* turbopackIgnore: true */ path.resolve(
          /* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./var/uploads",
        ),
        name,
      ),
    );
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    throw new AppError(404, "Image not found.");
  }
});
