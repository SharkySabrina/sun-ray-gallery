"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

async function convertForUpload(file: File): Promise<File> {
  const isHeic =
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    /\.(heic|heif)$/i.test(file.name);

  if (!isHeic) {
    return file;
  }

  const heic2any = (await import("heic2any")).default;
  const result = await heic2any({
    blob: file,
    toType: "image/jpeg",
    quality: 0.95,
  });

  const jpegBlob = Array.isArray(result) ? result[0] : result;

  if (!jpegBlob) {
    throw new Error("The HEIC image could not be converted.");
  }

  return new File(
    [jpegBlob],
    file.name.replace(/\.(heic|heif)$/i, ".jpg"),
    { type: "image/jpeg" },
  );
}

export function UploadForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formElement = event.currentTarget;
    setErrorMessage("");
    setSuccessMessage("");

    if (!file) {
      setErrorMessage("Choose an image first.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage("The image must be 10 MB or smaller.");
      return;
    }

    setIsUploading(true);

    try {
      const fileToUpload = await convertForUpload(file);

      if (fileToUpload.size > MAX_FILE_SIZE) {
        setErrorMessage("The converted image is larger than 10 MB.");
        return;
      }

      if (!IMAGE_TYPES[fileToUpload.type]) {
        setErrorMessage("Choose a JPG, PNG, WebP, GIF, HEIC, or HEIF image.");
        return;
      }

      const formData = new FormData();
      formData.append("image", fileToUpload);

      const response = await fetch("/api/gallery/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        setErrorMessage(result?.error ?? "The image could not be uploaded.");
        return;
      }

      formElement.reset();
      setFile(null);
      setSuccessMessage("Image uploaded.");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The image could not be converted or uploaded.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <section className="rounded-2xl bg-card p-6 text-card-foreground shadow-xl">
      <h2 className="text-2xl font-bold">Add to the gallery</h2>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <label htmlFor="gallery-image" className="block font-medium">
          Choose an image
        </label>

        <input
          id="gallery-image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif"
          required
          onChange={(event) => {
            setFile(event.currentTarget.files?.[0] ?? null);
            setErrorMessage("");
            setSuccessMessage("");
          }}
          className="block w-full cursor-pointer rounded-lg border border-[#1c2450]/40 bg-white/80 p-2 text-sm text-black file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-button file:px-4 file:py-2 file:font-semibold file:text-button-foreground hover:file:bg-button-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c2450]"
        />

        {errorMessage && (
          <p role="alert" className="font-medium text-red-900">
            {errorMessage}
          </p>
        )}

        {successMessage && (
          <p role="status" className="font-medium">
            {successMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={!file || isUploading}
          className="w-full rounded-lg bg-button px-4 py-3 font-semibold text-button-foreground transition hover:bg-button-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUploading ? "Converting and uploading..." : "Upload image"}
        </button>
      </form>
    </section>
  );
}