import { z } from "zod";
export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(72)
  .refine((v) => Buffer.byteLength(v, "utf8") <= 72, "Password is too long.");
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  password: passwordSchema,
});
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
});
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(120);
export const imageUrl = z
  .string()
  .max(1000)
  .refine((v) => {
    if (/^\/(?:images|api\/uploads)\/[a-zA-Z0-9_.-]+$/.test(v)) return true;
    try {
      const u = new URL(v);
      const allowed = process.env.STORAGE_PUBLIC_URL;
      return (
        !!allowed &&
        u.protocol === "https:" &&
        u.origin === new URL(allowed).origin
      );
    } catch {
      return false;
    }
  }, "Upload an image or use an approved storage URL.");
export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug,
  description: z.string().max(1500),
  image: z.union([imageUrl, z.literal("")]),
  active: z.boolean(),
});
export const variantSchema = z
  .object({
    id: z.string().optional(),
    expectedStock: z.number().int().min(0).optional(),
    sku: z.string().trim().min(2).max(80),
    label: z.string().trim().min(1).max(60),
    weightGrams: z.number().int().min(1).max(100000),
    price: z.number().int().min(100).max(10000000),
    compareAtPrice: z.number().int().positive().max(10000000).nullable(),
    stock: z.number().int().min(0).max(100000),
    active: z.boolean(),
  })
  .refine((v) => v.compareAtPrice === null || v.compareAtPrice > v.price, {
    message: "Compare-at price must exceed selling price.",
    path: ["compareAtPrice"],
  });
export const productSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    slug,
    sku: z.string().trim().min(2).max(80),
    categoryId: z.string().min(1),
    shortDescription: z.string().trim().min(10).max(300),
    description: z.string().trim().min(20).max(10000),
    ingredients: z.string().trim().min(1).max(1500),
    origin: z.string().trim().min(2).max(150),
    specifications: z.string().max(2000),
    active: z.boolean(),
    featured: z.boolean(),
    images: z
      .array(z.object({ url: imageUrl, alt: z.string().min(1).max(160) }))
      .min(1)
      .max(8),
    variants: z.array(variantSchema).min(1).max(20),
  })
  .refine(
    (v) =>
      new Set(v.variants.map((x) => x.sku)).size === v.variants.length &&
      new Set(v.variants.flatMap((x) => (x.id ? [x.id] : []))).size ===
        v.variants.filter((x) => x.id).length,
    { message: "Variant SKUs must be unique.", path: ["variants"] },
  );
export const addressSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  phone: z
    .string()
    .regex(/^(?:\+91)?[6-9][0-9]{9}$/, "Enter a valid Indian mobile number."),
  line1: z.string().trim().min(5).max(200),
  line2: z.string().trim().max(200).default(""),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, "Enter a six-digit pincode."),
  country: z.literal("IN"),
});
export const checkoutSchema = z.object({
  address: addressSchema,
  promo: z.string().trim().max(50).default(""),
  idempotencyKey: z.string().uuid(),
});
export const cartSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(0).max(99),
});
export const orderUpdateSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ]),
  trackingNumber: z.string().max(150).default(""),
});
