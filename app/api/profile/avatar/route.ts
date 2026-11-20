import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be signed in to upload a profile picture." },
      { status: 401 },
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

  const avatar = formData.get("avatar");

  if (!(avatar instanceof File)) {
    return NextResponse.json(
      { error: "Choose a picture to upload." },
      { status: 400 },
    );
  }

  if (avatar.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "The picture must be 5 MB or smaller." },
      { status: 400 },
    );
  }

  const extension = IMAGE_EXTENSIONS[avatar.type];

  if (!extension) {
    return NextResponse.json(
      { error: "Choose a JPG, PNG, or WebP picture." },
      { status: 400 },
    );
  }

  const filePath = `${user.id}/avatar.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(filePath, avatar, {
      cacheControl: "0",
      contentType: avatar.type,
      upsert: true,
    });

  if (uploadError) {
    console.error("Profile picture upload failed:", uploadError.message);
    return NextResponse.json(
      { error: "Could not upload your profile picture." },
      { status: 500 },
    );
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const { data: publicUrlData } = supabase.storage
    .from("avatars")
    .getPublicUrl(filePath);

  const avatarUrl = `${publicUrlData.publicUrl}?v=${Date.now()}`;

  const { error: profileError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        display_name:
          existingProfile?.display_name ??
          user.user_metadata?.display_name ??
          "Gallery member",
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

  if (profileError) {
    console.error("Could not save profile picture URL:", profileError.message);
    return NextResponse.json(
      { error: "The picture uploaded, but its profile could not be updated." },
      { status: 500 },
    );
  }

  return NextResponse.json({ avatarUrl });
}