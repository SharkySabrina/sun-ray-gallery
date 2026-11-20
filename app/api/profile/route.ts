import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be signed in to view your profile." },
      { status: 401 },
    );
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Could not load your profile." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    displayName: data?.display_name ?? "",
    avatarUrl: data?.avatar_url ?? "",
  }); 
}

export async function PATCH(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be signed in to change your profile." },
      { status: 401 },
    );
  }

  let input: { displayName?: unknown };

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (typeof input.displayName !== "string") {
    return NextResponse.json(
      { error: "A display name is required." },
      { status: 400 },
    );
  }

  const displayName = input.displayName.trim();

  if (displayName.length < 1 || displayName.length > 32) {
    return NextResponse.json(
      { error: "Your display name must be 1 to 32 characters." },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        display_name: displayName,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    )
    .select("display_name")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "That display name is already taken." },
        { status: 409 },
      );
    }

    console.error("Could not save profile:", error.message);

    return NextResponse.json(
      { error: "Could not save your profile." },
      { status: 500 },
    );
  }

  return NextResponse.json({ displayName: data.display_name });
}