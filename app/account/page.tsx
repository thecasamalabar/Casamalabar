import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { ProfileForm, LogoutButton } from "@/components/profile";
export default async function Account() {
  const user = await requireUser();
  return (
    <main id="main" className="container page-space">
      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR CASAMALABAR</p>
          <h1>
            Hello, <em>{user.name.split(" ")[0]}.</em>
          </h1>
        </div>
        <LogoutButton />
      </div>
      <div className="account-links">
        <Link className="button" href="/account/orders">
          View your orders
        </Link>
        {user.role === "ADMIN" && (
          <Link className="button outline" href="/admin">
            Open admin dashboard
          </Link>
        )}
      </div>
      <ProfileForm name={user.name} email={user.email} />
    </main>
  );
}
