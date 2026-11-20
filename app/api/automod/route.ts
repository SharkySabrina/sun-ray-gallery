import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const FILTER_ID_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;

type RuleAction = "remove_terms" | "block_comment";

function isRuleAction(value: unknown): value is RuleAction {
  return value === "remove_terms" || value === "block_comment";
}

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error("Supabase server key is not configured.");
  }

  return createSupabaseAdminClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function authorizeAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "You must be signed in." },
        { status: 401 },
      ),
    };
  }

  const allowedUserIds = [
    process.env.NEXT_PUBLIC_SABRINA_SUPABASE_UID,
    process.env.NEXT_PUBLIC_SUNNY_SUPABASE_UID,
  ].filter((id): id is string => Boolean(id));

  if (!allowedUserIds.includes(user.id)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "You are not allowed to manage AutoMod." },
        { status: 403 },
      ),
    };
  }

  return { ok: true as const };
}

export async function GET() {
  const authorization = await authorizeAdmin();
  if (!authorization.ok) return authorization.response;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("automod_rules")
      .select("filter_id, name, enabled, action, terms, updated_at")
      .order("name");

    if (error) throw error;

    return NextResponse.json({ rules: data });
  } catch (error) {
    console.error("Could not load AutoMod categories:", error);
    return NextResponse.json(
      { error: "Could not load AutoMod categories." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.ok) return authorization.response;

  let input: { name?: unknown; action?: unknown };

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (typeof input.name !== "string" || !isRuleAction(input.action)) {
    return NextResponse.json(
      { error: "A category name and valid action are required." },
      { status: 400 },
    );
  }

  const name = input.name.trim().replace(/\s+/g, " ");

  if (!name || name.length > 40) {
    return NextResponse.json(
      { error: "Category names must be 1 to 40 characters." },
      { status: 400 },
    );
  }

  const filterId = name
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (!filterId || filterId.length > 48) {
    return NextResponse.json(
      { error: "That category name cannot be used. Try a different name." },
      { status: 400 },
    );
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("automod_rules")
      .insert({
        filter_id: filterId,
        name,
        enabled: true,
        action: input.action,
        terms: [],
        updated_at: new Date().toISOString(),
      })
      .select("filter_id, name, enabled, action, terms, updated_at")
      .single();

    if (error?.code === "23505") {
      return NextResponse.json(
        { error: "A category with that name already exists." },
        { status: 409 },
      );
    }

    if (error) throw error;

    return NextResponse.json({ rule: data }, { status: 201 });
  } catch (error) {
    console.error("Could not create AutoMod category:", error);
    return NextResponse.json(
      { error: "Could not create the category." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.ok) return authorization.response;

  let input: {
    filterId?: unknown;
    operation?: unknown;
    term?: unknown;
    enabled?: unknown;
    action?: unknown;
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
    typeof input.filterId !== "string" ||
    !FILTER_ID_PATTERN.test(input.filterId)
  ) {
    return NextResponse.json(
      { error: "A valid category is required." },
      { status: 400 },
    );
  }

  try {
    const admin = createAdminClient();
    const { data: current, error: readError } = await admin
      .from("automod_rules")
      .select("terms")
      .eq("filter_id", input.filterId)
      .maybeSingle();

    if (readError) throw readError;

    if (!current) {
      return NextResponse.json(
        { error: "That category could not be found." },
        { status: 404 },
      );
    }

    const updates: {
      terms?: string[];
      enabled?: boolean;
      action?: RuleAction;
      updated_at: string;
    } = { updated_at: new Date().toISOString() };

    if (input.operation === "add_term" || input.operation === "remove_term") {
      if (typeof input.term !== "string") {
        return NextResponse.json(
          { error: "Enter a word or phrase." },
          { status: 400 },
        );
      }

      const term = input.term.trim();

      if (!term || term.length > 100) {
        return NextResponse.json(
          { error: "Terms must be 1 to 100 characters." },
          { status: 400 },
        );
      }

      const terms: string[] = Array.isArray(current.terms)
        ? current.terms
        : [];
      const normalizedTerm = term.normalize("NFKC").toLowerCase();

      if (input.operation === "add_term") {
        if (
          terms.some(
            (existing) =>
              existing.normalize("NFKC").toLowerCase() === normalizedTerm,
          )
        ) {
          return NextResponse.json(
            { error: "That term is already in this category." },
            { status: 409 },
          );
        }

        updates.terms = [...terms, term];
      } else {
        updates.terms = terms.filter(
          (existing) =>
            existing.normalize("NFKC").toLowerCase() !== normalizedTerm,
        );
      }
    } else if (input.operation === "set_enabled") {
      if (typeof input.enabled !== "boolean") {
        return NextResponse.json(
          { error: "A valid enabled setting is required." },
          { status: 400 },
        );
      }

      updates.enabled = input.enabled;
    } else if (input.operation === "set_action") {
      if (!isRuleAction(input.action)) {
        return NextResponse.json(
          { error: "Choose a valid AutoMod action." },
          { status: 400 },
        );
      }

      updates.action = input.action;
    } else {
      return NextResponse.json(
        { error: "That category update is not supported." },
        { status: 400 },
      );
    }

    const { data, error } = await admin
      .from("automod_rules")
      .update(updates)
      .eq("filter_id", input.filterId)
      .select("filter_id, name, enabled, action, terms, updated_at")
      .single();

    if (error) throw error;

    return NextResponse.json({ rule: data });
  } catch (error) {
    console.error("Could not update AutoMod category:", error);
    return NextResponse.json(
      { error: "Could not update the category." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.ok) return authorization.response;

  let input: { filterId?: unknown };

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (
    typeof input.filterId !== "string" ||
    !FILTER_ID_PATTERN.test(input.filterId)
  ) {
    return NextResponse.json(
      { error: "A valid category is required." },
      { status: 400 },
    );
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("automod_rules")
      .delete()
      .eq("filter_id", input.filterId)
      .select("filter_id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { error: "That category could not be found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Could not delete AutoMod category:", error);
    return NextResponse.json(
      { error: "Could not delete the category." },
      { status: 500 },
    );
  }
}