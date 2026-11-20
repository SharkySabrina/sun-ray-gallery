import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_USERS = new Set([
  process.env.NEXT_PUBLIC_SABRINA_SUPABASE_UID,
  process.env.NEXT_PUBLIC_SUNNY_SUPABASE_UID
]);

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function generateNumericName() {
  const firstDigit = randomInt(1, 10).toString();
  const remainingDigits = Array.from({ length: 31 }, () =>
    randomInt(0, 10).toString(),
  ).join("");

  return firstDigit + remainingDigits;
}

export async function POST(request: Request) {
  console.info("POST /api/gallery/upload");

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be signed in to upload." },
      { status: 401 },
    );
  }

  if (!ALLOWED_USERS.has(user.id)) {
    return NextResponse.json(
      { error: "You are not allowed to upload images." },
      { status: 403 },
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "The upload form could not be read." },
      { status: 400 },
    );
  }

  const image = formData.get("image");

  if (!(image instanceof File)) {
    return NextResponse.json(
      { error: "Choose an image first." },
      { status: 400 },
    );
  }

  if (image.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "The image must be 10 MB or smaller." },
      { status: 400 },
    );
  }

  const extension = IMAGE_EXTENSIONS[image.type];

  if (!extension) {
    return NextResponse.json(
      { error: "Choose a JPG, PNG, WebP, or GIF image." },
      { status: 400 },
    );
  }

  const filePath = `${generateNumericName()}.${extension}`;
  
  const { error: uploadError } = await supabase.storage
    .from("gallery")
    .upload(filePath, image, {
      cacheControl: "3600",
      contentType: image.type,
      upsert: false,
    });

  if (uploadError) {
    console.error("Gallery upload failed:", uploadError.message);

    return NextResponse.json(
      { error: uploadError.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, filePath });
}