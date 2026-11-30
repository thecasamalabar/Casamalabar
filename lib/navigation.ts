export function safeReturnPath(value: string | null, origin: string): string {
  try {
    const url = new URL(value || "/account", origin);
    return url.origin === origin
      ? url.pathname + url.search + url.hash
      : "/account";
  } catch {
    return "/account";
  }
}
