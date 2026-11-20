import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_USERS = new Set([
  process.env.NEXT_PUBLIC_SABRINA_SUPABASE_UID,
  process.env.NEXT_PUBLIC_SUNNY_SUPABASE_UID
]);

const IMAGE_PATH_PATTERN = /^[0-9]{32}\.(jpg|png|webp|gif)$/i;

function createSlug(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function PATCH(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  if (!ALLOWED_USERS.has(user.id)) {
    return NextResponse.json(
      { error: "You are not allowed to rename gallery images." },
      { status: 403 },
    );
  }

  let input: { filePath?: unknown; nickname?: unknown };

  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (
    typeof input.filePath !== "string" ||
    !IMAGE_PATH_PATTERN.test(input.filePath)
  ) {
    return NextResponse.json({ error: "Invalid image filename." }, { status: 400 });
  }

  if (typeof input.nickname !== "string") {
    return NextResponse.json({ error: "Enter a nickname." }, { status: 400 });
  }

  const nickname = input.nickname.trim();

  if (nickname.length < 1 || nickname.length > 80) {
    return NextResponse.json(
      { error: "Nickname must be 1 to 80 characters." },
      { status: 400 },
    );
  }

  const slug = createSlug(nickname);

  if (!slug) {
    return NextResponse.json(
      { error: "Use at least one letter or number in the nickname." },
      { status: 400 },
    );
  }

  const { error } = await supabase.from("gallery_image_metadata").upsert(
    {
      file_path: input.filePath,
      nickname,
      slug,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "file_path" },
  );

  if (error?.code === "23505") {
    return NextResponse.json(
      { error: "That nickname is already being used for another image." },
      { status: 409 },
    );
  }

  if (error) {
    console.error("Could not save image nickname:", error.message);

    return NextResponse.json(
      { error: "Could not save the image nickname." },
      { status: 500 },
    );
  }

  return NextResponse.json({ filePath: input.filePath, nickname, slug });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be signed in to delete a nickname." },
      { status: 401 },
    );
  }

  const allowedUsers = new Set([
    "4197c8c7-39f4-43b6-a0f6-1ac03df1002b",
    "f832f623-a91b-4471-9e63-7745d7ef93ce",
  ]);

  if (!allowedUsers.has(user.id)) {
    return NextResponse.json(
      { error: "You are not allowed to delete image nicknames." },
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
    !/^[0-9]{32}\.(?:jpe?g|png|webp|gif|avif)$/i.test(input.filePath)
  ) {
    return NextResponse.json(
      { error: "A valid image file path is required." },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("gallery_image_metadata")
    .delete()
    .eq("file_path", input.filePath)
    .select("file_path")
    .maybeSingle();

  if (error) {
    console.error("Could not delete image nickname:", error.message);
    return NextResponse.json(
      { error: "Could not delete the image nickname." },
      { status: 500 },
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "This image does not have a saved nickname." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}