import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_DELETE_USERS = new Set([
  process.env.NEXT_PUBLIC_SABRINA_SUPABASE_UID,
  process.env.NEXT_PUBLIC_SUNNY_SUPABASE_UID,
]);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be signed in to delete comments." },
      { status: 401 },
    );
  }

  if (!ALLOWED_DELETE_USERS.has(user.id)) {
    return NextResponse.json(
      { error: "You are not allowed to delete comments." },
      { status: 403 },
    );
  }

  let input: { commentId?: unknown };

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (
    typeof input.commentId !== "string" ||
    !UUID_PATTERN.test(input.commentId)
  ) {
    return NextResponse.json(
      { error: "A valid commentId is required." },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("gallery_comments")
    .delete()
    .eq("id", input.commentId)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Could not delete gallery comment:", error.message);

    return NextResponse.json(
      { error: "Could not delete the comment." },
      { status: 500 },
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "Comment not found or deletion was not allowed." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, deletedId: data.id });
}