"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { createClient } from "@/lib/supabase/client";

export function SignupForm() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    setIsLoading(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    if (data.session) {
      router.replace("/gallery");
      router.refresh();
      return;
    }

    setSuccessMessage(
      "Account created. Check your email for a confirmation link, then log in."
    );
  }

  return (
    <section className="flex aspect-square w-full max-w-lg flex-col justify-center rounded-2xl bg-card p-6 text-card-colour shadow-xl sm:p-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Create an account</h1>
      <p className="mt-2 text-base sm:text-lg">
        Join Sunny&apos;s gallery.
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
            autoComplete="new-password"
            minLength={6}
            required
            className="w-full rounded-lg border border-[#1c2450]/40 bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1c2450] font-sans"
          />
        </div>

        {errorMessage && (
          <p role="alert" className="text-sm font-medium text-red-900">
            {errorMessage}
          </p>
        )}

        {successMessage && (
          <p role="status" className="text-sm font-medium">
            {successMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-button px-4 py-3 font-semibold text-button-foreground transition hover:bg-button-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Creating account..." : "Sign up"}
        </button>
      </form>

      <p className="mt-6 text-center">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold underline underline-offset-4"
        >
          Log in
        </Link>
      </p>
    </section>
  );
}