import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import CommentsSection from "@/components/comments/comment-section";
import { ImageNicknameForm } from "@/components/gallery/metadata/image-nickname-form";
import { NicknameDeleteButton } from "@/components/gallery/metadata/nickname-delete-button";
import { DeleteImageButton } from "@/components/gallery/delete-button-image";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

type GalleryImagePageProps = {
  params: Promise<{ imageName: string }>;
};

const STORAGE_FILE_PATTERN =
  /^[0-9]{32}\.(?:jpe?g|png|webp|gif|avif)$/i;

export default function GalleryImagePage({ params }: GalleryImagePageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto min-h-svh w-full max-w-5xl px-4 py-8 sm:px-6">
          <p>Loading image...</p>
        </main>
      }
    >
      <GalleryImageContent params={params} />
    </Suspense>
  );
}

async function GalleryImageContent({ params }: GalleryImagePageProps) {
  await connection();

  const { imageName } = await params;
  const isExtensionPage = STORAGE_FILE_PATTERN.test(imageName);
  const supabase = await createClient();

  // First treat the URL segment as a nickname slug.
  const { data: metadata, error: metadataError } = await supabase
    .from("gallery_image_metadata")
    .select("file_path, nickname")
    .eq("slug", imageName)
    .maybeSingle();

  if (metadataError) {
    throw new Error("Could not load image metadata.");
  }

  // Keep old filename URLs working while images are being given slugs.
  const filePath =
    metadata?.file_path ??
    (STORAGE_FILE_PATTERN.test(imageName) ? imageName : null);

  if (!filePath) {
    notFound();
  }

  const { data: imageData } = supabase.storage
    .from("gallery")
    .getPublicUrl(filePath);

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  const canEditMetadata =
    userId === process.env.NEXT_PUBLIC_SABRINA_SUPABASE_UID ||
    userId === process.env.NEXT_PUBLIC_SUNNY_SUPABASE_UID;

  const title =
    metadata?.nickname ??
    filePath.replace(/\.[^.]+$/, "");

  const hasNickname = Boolean(metadata?.nickname);

  return (
    <main className="mx-auto min-h-svh w-full max-w-5xl px-4 py-8 sm:px-6">
      <Link
        href="/gallery"
        className="text-sm font-medium text-blue-700 hover:underline dark:text-blue-300"
      >
        ← Back to gallery
      </Link>

      {canEditMetadata && isExtensionPage && (
        <ImageNicknameForm
          filePath={filePath}
        />
      )}

      { canEditMetadata && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <DeleteImageButton filePath={filePath} />

            {!isExtensionPage && hasNickname && (
              <NicknameDeleteButton filePath={filePath} />
            )}
          </div>
        </>
      )}

      <h1 className="mt-6 wrap-break-word text-2xl font-semibold">
        {title}
      </h1>

      <div className="mt-5 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-900">
        <Image
          src={imageData.publicUrl}
          alt={title}
          width={1600}
          height={1200}
          unoptimized
          className="mx-auto h-auto max-h-[75vh] w-auto max-w-full object-contain"
        />
      </div>

      <CommentsSection filePath={filePath} />
    </main>
  );
}