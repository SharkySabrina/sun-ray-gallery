import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_USERS = new Set([
  process.env.NEXT_PUBLIC_SABRINA_SUPABASE_UID,
  process.env.NEXT_PUBLIC_SUNNY_SUPABASE_UID,
]);

const IMAGE_PATH_PATTERN = /^[0-9]{32}\.(jpg|png|webp|gif)$/i;

export async function DELETE(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be signed in to delete an image." },
      { status: 401 },
    );
  }

  if (!ALLOWED_USERS.has(user.id)) {
    return NextResponse.json(
      { error: "You are not allowed to delete images." },
      { status: 403 },
    );
  }

  let input: { filePath?: unknown };

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (
    typeof input.filePath !== "string" ||
    !IMAGE_PATH_PATTERN.test(input.filePath)
  ) {
    return NextResponse.json(
      { error: "A valid image file path is required." },
      { status: 400 },
    );
  }

  const filePath = input.filePath;

  // 1. Delete the image from the 'gallery' bucket first
  const { data: deletedFiles, error: storageError } = await supabase.storage
    .from("gallery")
    .remove([filePath]);

  if (storageError) {
    console.error("Could not delete gallery image:", storageError.message);
    return NextResponse.json(
      { error: "Could not delete the image from storage." },
      { status: 500 },
    );
  }

  if (!deletedFiles || deletedFiles.length === 0) {
    return NextResponse.json(
      { error: "Image not found or blocked by storage permissions." },
      { status: 404 },
    );
  }

  // 2. Delete the nickname (if one exists) from gallery_image_metadata
  const { error: metadataError } = await supabase
    .from("gallery_image_metadata")
    .delete()
    .eq("file_path", filePath);

  if (metadataError) {
    console.error("Could not delete image metadata:", metadataError.message);
    return NextResponse.json(
      { error: "Image deleted, but could not delete the image's nickname." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
