export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function assertAdmin(user: { role: string; active: boolean } | null) {
  if (!user) throw new AppError(401, "Please sign in.");
  if (!user.active || user.role !== "ADMIN")
    throw new AppError(403, "Administrator access required.");
}
