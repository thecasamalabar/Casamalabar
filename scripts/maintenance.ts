import "dotenv/config";
import { db } from "../lib/db";
import { reconcileExpiredOrders } from "../lib/payments";
async function main() {
  const payments = await reconcileExpiredOrders();
  const cutoff = new Date(Date.now() - 30 * 86400000);
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.cart.deleteMany({
    where: { userId: null, updatedAt: { lt: cutoff } },
  });
  console.log("Maintenance completed", payments);
  if (payments.retry) process.exitCode = 1;
}
main()
  .catch(() => {
    console.error(
      "Maintenance failed; check database and payment provider availability.",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
