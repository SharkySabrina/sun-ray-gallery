"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function ImageNicknameForm({ filePath }: { filePath: string }) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    const formData = new FormData(event.currentTarget);
    const nickname = String(formData.get("nickname") ?? "").trim();

    try {
      const response = await fetch("/api/gallery/metadata", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath, nickname }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "The nickname could not be saved.");
      }

      router.replace(`/gallery/${encodeURIComponent(result.slug)}`);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "The nickname could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-3">
      <label htmlFor="image-nickname" className="block font-medium">
        Image nickname
      </label>

      <input
        id="image-nickname"
        name="nickname"
        type="text"
        maxLength={80}
        required
        placeholder="Give this image a nickname"
        className="w-full rounded-lg border px-3 py-2"
      />

      {error && <p role="alert">{error}</p>}
      {success && <p>{success}</p>}

      <button type="submit" disabled={saving} className="rounded-md border border-current px-4 py-2 text-sm font-medium transition-colors hover:bg-button-hover hover:text-button-hover-foreground disabled:cursor-not-allowed disabled:opacity-60">
        {saving ? "Saving..." : "Save nickname"}
      </button>
    </form>
  );
}