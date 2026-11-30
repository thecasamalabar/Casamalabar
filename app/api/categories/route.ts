import { api } from "@/lib/http";
import { db } from "@/lib/db";
export const GET = api(async () =>
  db.category.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
);
