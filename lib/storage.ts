import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { required } from "./config";
import { AppError } from "./errors";
export async function uploadImage(file: File) {
  if (
    file.size > 5 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw new AppError(400, "Upload a JPEG, PNG or WebP image up to 5 MB.");
  const input = Buffer.from(await file.arrayBuffer());
  let bytes: Buffer;
  try {
    bytes = await sharp(input, { limitInputPixels: 24000000 })
      .rotate()
      .resize(1800, 1800, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw new AppError(400, "The image could not be read.");
  }
  const name = `${randomUUID()}.webp`;
  if (process.env.STORAGE_PROVIDER === "s3") {
    const client = new S3Client({
      region: required("STORAGE_REGION"),
      ...(process.env.STORAGE_ENDPOINT
        ? { endpoint: process.env.STORAGE_ENDPOINT, forcePathStyle: true }
        : {}),
      credentials: {
        accessKeyId: required("STORAGE_ACCESS_KEY"),
        secretAccessKey: required("STORAGE_SECRET_KEY"),
      },
    });
    await client.send(
      new PutObjectCommand({
        Bucket: required("STORAGE_BUCKET"),
        Key: name,
        Body: bytes,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return `${required("STORAGE_PUBLIC_URL").replace(/\/$/, "")}/${name}`;
  }
  const dir = path.resolve(
    /* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./var/uploads",
  );
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes, { flag: "wx" });
  return `/api/uploads/${name}`;
}
