import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
export const metadata = {
  title: "Create account",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <main id="main" className="auth-page">
      <Suspense fallback={<p>Loading…</p>}>
        <AuthForm register={true} />
      </Suspense>
    </main>
  );
}
