import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const IMAGE_PATH_PATTERN = /^[0-9]{32}\.(jpg|png|webp|gif)$/i;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type AutomodRule = {
  enabled: boolean;
  action: "remove_terms" | "block_comment";
  terms: string[];
};

function createAutomodClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    throw new Error("Supabase server key is not configured.");
  }

  return createSupabaseAdminClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function makeTermPattern(term: string) {
  const escapedTerm = term
    .trim()
    .split(/\s+/u)
    .map(escapeRegExp)
    .join("\\s+");

  return new RegExp(
    `(^|[^\\p{L}\\p{N}_])(${escapedTerm})(?=$|[^\\p{L}\\p{N}_])`,
    "giu",
  );
}

function containsTerm(content: string, term: string) {
  return makeTermPattern(term).test(content);
}

function removeTerm(content: string, term: string) {
  return content.replace(makeTermPattern(term), "$1");
}

function cleanRemovedContent(content: string) {
  return content
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\s+([,.;!?])/g, "$1")
    .trim();
}

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be signed in to comment." },
      { status: 401 },
    );
  }

  let input: {
    filePath?: unknown;
    content?: unknown;
    parentId?: unknown;
  };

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
      { error: "A valid image filePath is required." },
      { status: 400 },
    );
  }

  if (typeof input.content !== "string") {
    return NextResponse.json(
      { error: "Comment content is required." },
      { status: 400 },
    );
  }

  let content = input.content.trim();

  if (content.length < 1 || content.length > 2000) {
    return NextResponse.json(
      { error: "Comments must be between 1 and 2000 characters." },
      { status: 400 },
    );
  }

  let parentId: string | null = null;

  if (input.parentId !== undefined && input.parentId !== null) {
    if (
      typeof input.parentId !== "string" ||
      !UUID_PATTERN.test(input.parentId)
    ) {
      return NextResponse.json(
        { error: "The parent comment ID is invalid." },
        { status: 400 },
      );
    }

    parentId = input.parentId;
  }

  let rules: AutomodRule[];

  try {
    const automodSupabase = createAutomodClient();
    const { data, error } = await automodSupabase
      .from("automod_rules")
      .select("enabled, action, terms");

    if (error) {
      throw error;
    }

    rules = (data ?? []) as AutomodRule[];
  } catch (error) {
    console.error("Could not load AutoMod rules:", error);

    return NextResponse.json(
      { error: "Comment moderation could not be checked. Please try again." },
      { status: 500 },
    );
  }

  for (const rule of rules) {
    if (!rule.enabled || !Array.isArray(rule.terms)) continue;

    const terms = rule.terms.filter(
      (term): term is string =>
        typeof term === "string" && term.trim().length > 0,
    );

    if (rule.action === "block_comment") {
      const isBlocked = terms.some((term) => containsTerm(content, term));

      if (isBlocked) {
        return NextResponse.json(
          { error: "Your comment contains one or more terms that are banned. We wish for clean, friendly comments." },
          { status: 400 },
        );
      }
    }

    if (rule.action === "remove_terms") {
      for (const term of terms) {
        content = removeTerm(content, term);
      }

      content = cleanRemovedContent(content);
    }
  }

  if (content.length < 1) {
    return NextResponse.json(
      { error: "Your comment is empty after AutoMod removed blocked terms." },
      { status: 400 },
    );
  }

  if (content.length > 2000) {
    return NextResponse.json(
      { error: "Comments must be 2000 characters or fewer." },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("gallery_comments")
    .insert({
      file_path: input.filePath,
      parent_id: parentId,
      author_id: user.id,
      content,
    })
    .select(
      "id, file_path, parent_id, author_id, content, created_at, is_deleted",
    )
    .single();

  if (error) {
    console.error("Could not create gallery comment:", error.message);

    if (error.code === "23503") {
      return NextResponse.json(
        { error: "That parent comment does not belong to this image." },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Could not create the comment." },
      { status: 500 },
    );
  }

  return NextResponse.json({ comment: data }, { status: 201 });
}