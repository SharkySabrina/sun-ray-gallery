import Link from "next/link";
import { connection } from "next/server";

import { LogoutButton } from "@/components/auth/logout-button";
import { UploadButton } from "@/components/upload/upload-button";
import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { createClient } from "@/lib/supabase/server";
import { CopyrightYear } from "@/components/copyright-year";

export const instant = false;

export default async function GalleryPage() {
  await connection();

  const supabase = await createClient();

  // Guests can view the gallery; signed-in users also get account controls.
  const { data: claimsData } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(claimsData?.claims);
  const userId = claimsData?.claims?.sub;

  const canUpload =
    userId === process.env.NEXT_PUBLIC_SABRINA_SUPABASE_UID ||
    userId === process.env.NEXT_PUBLIC_SUNNY_SUPABASE_UID;

  const { data: files, error: listError } = await supabase.storage
    .from("gallery")
    .list("", {
      limit: 100,
      offset: 0,
      sortBy: { column: "created_at", order: "desc" },
    });

  const { data: imageMetadata, error: metadataError } = await supabase
    .from("gallery_image_metadata")
    .select("file_path, nickname, slug");

  const galleryError = listError ?? metadataError;

  const imageFiles = (files ?? [])
    .filter(
      (file) =>
        file.id !== null && /\.(jpe?g|png|gif|webp|avif)$/i.test(file.name),
    )
    .sort(
      (a, b) =>
        Date.parse(b.created_at ?? "") - Date.parse(a.created_at ?? ""),
    );

  const metadataByFilePath = new Map(
    (imageMetadata ?? []).map((item) => [item.file_path, item]),
  );

  const images = imageFiles.map((file) => {
    const { data } = supabase.storage.from("gallery").getPublicUrl(file.name);
    const metadata = metadataByFilePath.get(file.name);

    return {
      name: file.name,
      url: data.publicUrl,
      nickname: metadata?.nickname ?? null,
      slug: metadata?.slug ?? null,
    };
  });

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b bg-background text-foreground">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 p-4">
          <Link href="/gallery" className="text-xl font-bold">
            Sun Ray Gallery
          </Link>

          <nav className="flex items-center gap-4">
            {isLoggedIn ? (
              <>
                <span className="hidden text-sm sm:inline">Signed in</span>
                {canUpload && <UploadButton />}
                <Link
                  href="/profile"
                  className="rounded-md border border-current px-4 py-2 text-sm font-medium transition-colors hover:bg-button-hover hover:text-button-hover-foreground"
                >
                  Profile
                </Link>
                <LogoutButton />
              </>
            ) : (
              <>
                <Link
                  href="/"
                  className="rounded-md border border-current px-4 py-2 text-sm font-medium transition-colors hover:bg-button-hover hover:text-button-hover-foreground"
                >
                  Home
                </Link>
                <Link
                  href="/login"
                  className="rounded-md border border-current px-4 py-2 text-sm font-medium transition-colors hover:bg-button-hover hover:text-button-hover-foreground"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-md border border-current px-4 py-2 text-sm font-medium transition-colors hover:bg-button-hover hover:text-button-hover-foreground"
                >
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 p-6">
        <h1 className="text-3xl font-bold">Gallery</h1>

        {galleryError ? (
          <p className="mt-6" role="alert">
            Couldn&apos;t load the gallery: {galleryError.message}
          </p>
        ) : images.length === 0 ? (
          <p className="mt-6">There aren&apos;t any images in the gallery yet.</p>
        ) : (
          <GalleryGrid images={images} />
        )}
      </main>

      <footer className="mx-auto w-full max-w-6xl border-t bg-background/70 p-4 text-sm text-muted-foreground">
        <CopyrightYear />
      </footer>
    </div>
  );
}