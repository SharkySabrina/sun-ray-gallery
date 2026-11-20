"use client";

import { useState } from "react";

export function NicknameDeleteButton({ filePath }: { filePath: string }) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function deleteNickname() {
    if (!window.confirm("Delete this image nickname?")) return;

    setError("");
    setSuccess("");
    setDeleting(true);

    try {
      const response = await fetch("/api/gallery/metadata", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "The nickname could not be deleted.");
      }

      setSuccess("Nickname deleted.");
      window.location.href = "/gallery";
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "The nickname could not be deleted.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <button
      type="button"
      onClick={deleteNickname}
      disabled={deleting}
      className="rounded-lg border border-red-600 px-3 py-2 text-red-700 disabled:opacity-50"
    >
      {deleting ? "Deleting..." : "Delete nickname"}
    </button>
  );
}