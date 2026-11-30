import { api, sameOrigin } from "@/lib/http";
import { logout } from "@/lib/auth";
export const POST = api(async (request) => {
  sameOrigin(request);
  await logout();
  return { ok: true };
});
