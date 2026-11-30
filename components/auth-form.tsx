"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { safeReturnPath } from "@/lib/navigation";
import { request } from "@/lib/client";
import { useShop } from "./provider";
export function AuthForm({ register = false }: { register?: boolean }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const { refresh } = useShop();
  const next = params.get("next");
  return (
    <form
      className="form-card"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const data = Object.fromEntries(new FormData(e.currentTarget));
        try {
          await request(`/api/auth/${register ? "register" : "login"}`, {
            method: "POST",
            body: JSON.stringify(data),
          });
          await refresh();
          router.push(safeReturnPath(next, window.location.origin));
          router.refresh();
        } catch (e) {
          setError(e instanceof Error ? e.message : "Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="eyebrow">WELCOME TO CASAMALABAR</p>
      <h1>
        {register ? "Make yourself" : "Welcome"}
        <br />
        <em>{register ? "at home." : "back."}</em>
      </h1>
      {register && (
        <label>
          Your name
          <input
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
          />
        </label>
      )}
      <label>
        Email address
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={254}
        />
      </label>
      <label>
        Password
        <input
          type="password"
          name="password"
          autoComplete={register ? "new-password" : "current-password"}
          required
          minLength={register ? 12 : 1}
          maxLength={72}
        />
      </label>
      {register && <small>Use at least 12 characters.</small>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button full" disabled={busy}>
        {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
      </button>
      <p>
        {register ? "Already have an account?" : "New to Casamalabar?"}{" "}
        <Link
          className="text-link"
          href={`${register ? "/login" : "/register"}${next ? "?next=" + encodeURIComponent(next) : ""}`}
        >
          {register ? "Sign in" : "Create an account"}
        </Link>
      </p>
      {register && (
        <small>
          By creating an account, you agree to our{" "}
          <Link href="/terms">terms</Link> and{" "}
          <Link href="/privacy">privacy policy</Link>.
        </small>
      )}
    </form>
  );
}
