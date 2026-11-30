import { api } from "@/lib/http";
import { currentUser } from "@/lib/auth";
export const GET = api(async () => ({ user: await currentUser() }));
