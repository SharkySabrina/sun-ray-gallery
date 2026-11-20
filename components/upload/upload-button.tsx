"use client";

import { useRef } from "react";
import { UploadForm } from "./upload-form";

export function UploadButton() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="rounded-md border border-current px-4 py-2 text-sm font-medium transition-colors hover:text-button-hover-foreground hover:bg-button-hover"
      >
        Upload images
      </button>

      <dialog
        ref={dialogRef}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-transparent p-0 backdrop:bg-black/70"
      >
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-lg bg-button px-4 py-2 font-semibold text-button-foreground"
          >
            Close
          </button>
        </div>

        <UploadForm />
      </dialog>
    </>
  );
}