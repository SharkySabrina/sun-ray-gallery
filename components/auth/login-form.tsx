"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setIsLoading(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    router.replace("/gallery");
    return;
  }

  return (
    <section className="flex aspect-square w-full max-w-lg flex-col justify-center rounded-2xl bg-card p-6 text-card-colour shadow-xl sm:p-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Log in</h1>
      <p className="mt-2 text-base sm:text-lg">
        Sign in to Sunny&apos;s gallery.
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-6">
        <div>
          <label htmlFor="email" className="mb-2 block font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="w-full rounded-lg border border-[#1c2450]/40 bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1c2450] font-sans"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="w-full rounded-lg border border-[#1c2450]/40 bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1c2450] font-sans"
          />
        </div>

        {errorMessage && (
          <p role="alert" className="text-sm font-medium text-red-900">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-button px-4 py-3 font-semibold text-button-foreground transition hover:bg-button-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-center">
        Need an account?{" "}
        <Link
          href="/signup"
          className="font-semibold underline underline-offset-4"
        >
          Sign up
        </Link>
      </p>
    </section>
  );
}