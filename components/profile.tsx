"use client";
import { useState } from "react";
import { request } from "@/lib/client";
import { useShop } from "./provider";
export function ProfileForm({ name, email }: { name: string; email: string }) {
  const { notify, refresh } = useShop();
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="form-card profile-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await request("/api/profile", {
            method: "PATCH",
            body: JSON.stringify({
              name: new FormData(e.currentTarget).get("name"),
            }),
          });
          await refresh();
          notify("Profile updated");
        } catch (e) {
          notify(e instanceof Error ? e.message : "Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Your name
        <input
          name="name"
          defaultValue={name}
          required
          minLength={2}
          maxLength={100}
        />
      </label>
      <label>
        Email
        <input value={email} disabled />
      </label>
      <button className="button" disabled={busy}>
        Save profile
      </button>
    </form>
  );
}
export function LogoutButton() {
  return (
    <button
      className="text-link"
      onClick={async () => {
        await request("/api/auth/logout", { method: "POST" });
        window.location.assign("/");
      }}
    >
      Sign out
    </button>
  );
}
