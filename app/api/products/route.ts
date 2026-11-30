import { api } from "@/lib/http";
import { listProducts } from "@/lib/catalog";
export const GET = api(async (request) =>
  listProducts(new URL(request.url).searchParams),
);
