import { currentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
export const metadata = { robots: { index: false, follow: false } };
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await currentUser())) redirect("/login?next=/account");
  return children;
}
