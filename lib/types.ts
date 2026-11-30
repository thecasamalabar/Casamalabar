import type { Prisma } from "@prisma/client";
export type StoreProduct = Prisma.ProductGetPayload<{
  include: { category: true; images: true; variants: true };
}>;
export type CartData = {
  items: {
    id: string;
    quantity: number;
    variantId: string;
    variant: {
      id: string;
      label: string;
      price: number;
      stock: number;
      active: boolean;
      product: {
        id: string;
        slug: string;
        name: string;
        active: boolean;
        images: { url: string; alt: string }[];
        category: { active: boolean };
        variants: { id: string; label: string; stock: number }[];
      };
    };
  }[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
};
export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
};
