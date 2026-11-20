"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";

export default function ProfilePage() {
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch("/api/profile");
        const result = await response.json();

        if (response.status === 401) {
          setSignedOut(true);
          return;
        }

        if (!response.ok) {
          throw new Error(result.error ?? "Could not load your profile.");
        }

        setUsername(result.displayName ?? "");
        setAvatarUrl(result.avatarUrl ?? "");
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load your profile.",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not save your profile.");
      }

      const savedName = result.displayName ?? "";
      setUsername(savedName);
      setDisplayName("");
      setSuccess("Your display name has been updated.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  function selectAvatar(file?: File) {
  if (!file) return;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    setError("Choose a JPG, PNG, or WebP picture.");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setError("The picture must be 5 MB or smaller.");
    return;
  }

  setError("");
  setSuccess("");
  setAvatarFile(file);
  setAvatarPreview(URL.createObjectURL(file));
}

async function uploadAvatar() {
  if (!avatarFile) {
    setError("Choose a picture first.");
    return;
  }

  setUploadingAvatar(true);
  setError("");
  setSuccess("");

  try {
    const formData = new FormData();
    formData.set("avatar", avatarFile);

    const response = await fetch("/api/profile/avatar", {
      method: "POST",
      body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error ?? "Could not upload your picture.");
    }

    setAvatarUrl(result.avatarUrl);
    setAvatarPreview("");
    setAvatarFile(null);

    if (avatarInputRef.current) {
      avatarInputRef.current.value = "";
    }

    setSuccess("Profile picture updated.");
  } catch (uploadError) {
    setError(
      uploadError instanceof Error
        ? uploadError.message
        : "Could not upload your picture.",
    );
  } finally {
    setUploadingAvatar(false);
  }
}

  return (
    <div className="flex h-dvh flex-col">
      <header className="border-b border-white/15">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
          <nav className="flex items-center gap-3 text-sm">
            <Link
              href="/gallery"
              className="rounded-md border border-current px-4 py-2 font-medium transition-colors hover:bg-button-hover hover:text-button-hover-foreground"
            >
              <ArrowLeft className="mr-2 inline h-4 w-4" />
              Go Back
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 py-10">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          Profile
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          Choose the name people will see beside your comments.
        </p>

        {loading ? (
          <p className="mt-8 text-slate-500 dark:text-slate-400">
            Loading profile...
          </p>
        ) : signedOut ? (
          <p className="mt-8 text-slate-700 dark:text-slate-200">
            Sign in to view and edit your profile.
          </p>
        ) : (
          <form onSubmit={saveProfile} className="mt-8 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Username:
              </span>{" "}
              <span className="text-slate-700 dark:text-slate-300">
                {username || "Not set"}
              </span>
            </div>
            
            <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
  <h2 className="font-semibold text-slate-900 dark:text-white">
    Profile picture
  </h2>

  <div className="mt-3 flex items-center gap-4">
    {avatarPreview || avatarUrl ? (
      <Image
        src={avatarPreview || avatarUrl}
        alt="Profile picture"
        width={80}
        height={80}
        unoptimized
        className="size-20 rounded-full object-cover"
      />
    ) : (
      <div className="flex size-20 items-center justify-center rounded-full bg-slate-200 text-sm text-slate-500 dark:bg-slate-700 dark:text-slate-300">
        No picture
      </div>
    )}

    <div className="space-y-2">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => selectAvatar(event.target.files?.[0])}
        className="block w-full cursor-pointer rounded-lg border border-[#1c2450]/40 bg-white/80 p-2 text-sm text-black file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-button file:px-4 file:py-2 file:font-semibold file:text-button-foreground hover:file:bg-button-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c2450]"
      />

      <button
        type="button"
        onClick={uploadAvatar}
        disabled={!avatarFile || uploadingAvatar}
        className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {uploadingAvatar ? "Uploading..." : "Upload picture"}
      </button>
    </div>
  </div>
</section>

            <div>
              <label
                htmlFor="displayName"
                className="mb-2 block font-medium text-slate-800 dark:text-slate-200"
              >
                Display name
              </label>
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={32}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                placeholder="Enter a name"
              />
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                1–32 characters
              </p>
            </div>

            {error && (
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            )}

            {success && (
              <p className="text-sm text-green-700 dark:text-green-300">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={saving || !displayName.trim()}
              className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save profile"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}