"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogout() {
    setIsLoggingOut(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/auth/signout", {
        method: "POST",
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        setErrorMessage(result?.error ?? "Could not log out.");
        return;
      }

      // The gallery is public, so stay on it and refresh its signed-in state.
      router.refresh();
    } catch {
      setErrorMessage("Could not reach the server to log out.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoggingOut}
        className="rounded-md border border-current px-4 py-2 text-sm font-medium transition-colors hover:bg-button-hover hover:text-button-hover-foreground disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoggingOut ? "Logging out..." : "Log out"}
      </button>

      {errorMessage && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {errorMessage}
        </p>
      )}
    </div>
  );
}