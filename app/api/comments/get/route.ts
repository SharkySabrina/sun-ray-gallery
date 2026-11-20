import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const IMAGE_PATH_PATTERN = /^[0-9]{32}\.(jpg|png|webp|gif)$/i;

type CommentProfile = {
  displayName: string;
  avatarUrl: string | null;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const filePath = url.searchParams.get("filePath");

  if (!filePath || !IMAGE_PATH_PATTERN.test(filePath)) {
    return NextResponse.json(
      { error: "A valid image filePath is required." },
      { status: 400 },
    );
  }

  const supabase = await createClient();

  const { data: commentsData, error: commentsError } = await supabase
    .from("gallery_comments")
    .select("id, file_path, parent_id, author_id, content, is_deleted, created_at")
    .eq("file_path", filePath)
    .order("created_at", { ascending: true });

  if (commentsError) {
    console.error("Could not load gallery comments:", commentsError.message);

    return NextResponse.json(
      { error: "Could not load comments." },
      { status: 500 },
    );
  }

  const authorIds = [
    ...new Set(
      commentsData
        .map((comment) => comment.author_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const profilesByUserId = new Map<string, CommentProfile>();

  if (authorIds.length > 0) {
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, display_name, avatar_url")
      .in("id", authorIds);

    if (profilesError) {
      console.error("Could not load comment profiles:", profilesError.message);

      return NextResponse.json(
        { error: "Could not load comment authors." },
        { status: 500 },
      );
    }

    for (const profile of profiles ?? []) {
      profilesByUserId.set(profile.id, {
        displayName: profile.display_name ?? "Gallery member",
        avatarUrl: profile.avatar_url,
      });
    }
  }

  const comments = commentsData.map((comment) => {
    const profile = comment.author_id
      ? profilesByUserId.get(comment.author_id)
      : undefined;

    return {
      ...comment,
      display_name: comment.author_id
        ? (profile?.displayName ?? "Gallery member")
        : "Deleted user",
      avatar_url: comment.is_deleted ? null : (profile?.avatarUrl ?? null),
      content: comment.is_deleted ? "[deleted]" : comment.content,
    };
  });

  return NextResponse.json({ comments });
}