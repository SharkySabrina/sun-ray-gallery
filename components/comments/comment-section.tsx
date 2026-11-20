"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { ArrowRight, MessageCircle, Reply, Trash2 } from "lucide-react";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";
import Image from "next/image";

type Comment = {
  id: string;
  file_path: string;
  parent_id: string | null;
  author_id: string | null;
  avatar_url: string | null;
  display_name: string;
  content: string;
  is_deleted: boolean;
  created_at: string;
};

type CommentNode = Comment & {
  replies: CommentNode[];
};

type CommentsSectionProps = {
  filePath: string;
};

const DELETE_USER_IDS = new Set([
  process.env.NEXT_PUBLIC_SABRINA_SUPABASE_UID,
  process.env.NEXT_PUBLIC_SUNNY_SUPABASE_UID,
]);

function buildCommentTree(comments: Comment[]): CommentNode[] {
  const nodes = new Map<string, CommentNode>();

  for (const comment of comments) {
    nodes.set(comment.id, { ...comment, replies: [] });
  }

  const roots: CommentNode[] = [];

  for (const node of nodes.values()) {
    if (node.parent_id) {
      const parent = nodes.get(node.parent_id);

      if (parent) {
        parent.replies.push(node);
      } else {
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function CommentItem({
  comment,
  currentUserId,
  onReply,
  onDelete,
  depth = 0,
}: {
  comment: CommentNode;
  currentUserId: string | null;
  onReply: (comment: Comment) => void;
  onDelete: (commentId: string) => void;
  depth?: number;
}) {
  const canDelete =
    currentUserId !== null && DELETE_USER_IDS.has(currentUserId);

  const authorLabel = comment.is_deleted
    ? "Deleted user"
    : comment.display_name?.trim() || "Gallery member";

      useEffect(() => {
    console.log("Current User ID:", currentUserId);
    console.log("Allowed Delete IDs:", [...DELETE_USER_IDS]);
  }, [currentUserId]);

  return (
    <article
      className={
        depth === 0
          ? "rounded-2xl border border-orange-100 bg-white p-4 shadow-sm shadow-orange-950/[0.03] dark:border-white/10 dark:bg-white/[0.04]"
          : "rounded-xl bg-orange-50/70 p-3 dark:bg-white/[0.04]"
      }
    >
      <div className="flex items-start gap-3">
        <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-amber-200 to-orange-300 text-sm font-bold text-orange-950 dark:from-amber-300/80 dark:to-orange-400/80">
          {!comment.is_deleted && comment.avatar_url ? (
            <Image
              src={comment.avatar_url}
              alt=""
              fill
              unoptimized
              sizes="40px"
              className="object-cover"
            />
          ) : (
            getInitials(authorLabel)
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {authorLabel}
            </span>

            <span
              aria-hidden="true"
              className="text-orange-300 dark:text-orange-200/50"
            >
              ·
            </span>

            <time
              className="text-xs text-slate-500 dark:text-slate-400"
              dateTime={comment.created_at}
            >
              {formatDate(comment.created_at)}
            </time>
          </div>

          <p
            className={`mt-2 break-words whitespace-pre-wrap leading-7 ${
              comment.is_deleted
                ? "text-sm italic text-slate-400 dark:text-slate-500"
                : "text-sm text-slate-700 dark:text-slate-300"
            }`}
          >
            {comment.is_deleted ? "[deleted]" : comment.content}
          </p>

          <div className="mt-3 flex items-center gap-2">
            {!comment.is_deleted && currentUserId && (
              <button
                type="button"
                onClick={() => onReply(comment)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-orange-800 transition hover:bg-orange-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 dark:text-orange-200 dark:hover:bg-orange-300/10"
              >
                <Reply aria-hidden="true" className="size-3.5" />
                Reply
              </button>
            )}

            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(comment.id)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 dark:text-rose-300 dark:hover:bg-rose-300/10"
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      {comment.replies.length > 0 && (
        <div className="mt-4 space-y-3 border-l-2 border-orange-100 pl-3 dark:border-orange-200/15 sm:ml-5 sm:pl-4">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              currentUserId={currentUserId}
              onReply={onReply}
              onDelete={onDelete}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </article>
  );
}

export default function CommentsSection({
  filePath,
}: CommentsSectionProps) {
  const supabase = useMemo(() => createSupabaseClient(), []);

  const [comments, setComments] = useState<Comment[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [content, setContent] = useState("");
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [error, setError] = useState("");

  const loadComments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/comments/get?filePath=${encodeURIComponent(filePath)}`,
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not load comments.");
      }

      setComments(result.comments);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load comments.",
      );
    } finally {
      setLoading(false);
    }
  }, [filePath]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadComments();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadComments]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getUser().then(({ data }) => {
      if (mounted) {
        setCurrentUserId(data.user?.id ?? null);
        setAuthChecked(true);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUserId(session?.user.id ?? null);
      setAuthChecked(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);

  async function sendComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!content.trim()) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch("/api/comments/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filePath,
          content,
          parentId: replyTo?.id ?? null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not post comment.");
      }

      setContent("");
      setReplyTo(null);
      await loadComments();
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Could not post comment.",
      );
    } finally {
      setSending(false);
    }
  }

  async function deleteComment(commentId: string) {
    if (!window.confirm("Permanently delete this comment?")) return;

    setError("");

    try {
      const response = await fetch("/api/comments/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not delete comment.");
      }

      await loadComments();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete comment.",
      );
    }
  }

  const replyTarget = replyTo
    ? comments.find((comment) => comment.id === replyTo.id)
    : null;

  return (
    <section className="mt-12 w-full max-w-3xl">
      <div className="overflow-hidden rounded-3xl border border-amber-100 bg-gradient-to-br from-amber-50 via-white to-orange-50 shadow-sm shadow-orange-950/[0.04] dark:border-white/10 dark:from-slate-900 dark:via-slate-900 dark:to-orange-950/20">
        <header className="flex items-center justify-between gap-4 border-b border-amber-100/80 px-5 py-5 sm:px-7 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-amber-100 text-orange-800 dark:bg-amber-300/10 dark:text-amber-200">
              <MessageCircle
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.8}
              />
            </div>

            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Conversation
              </h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Share a thought about this image.
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-amber-200 bg-white/80 px-3 py-1 text-xs font-semibold text-orange-900 dark:border-white/10 dark:bg-white/5 dark:text-orange-100">
            {comments.length} {comments.length === 1 ? "comment" : "comments"}
          </span>
        </header>

        <div className="p-5 sm:p-7">
          {currentUserId ? (
            <form
              onSubmit={sendComment}
              className="rounded-2xl border border-amber-100 bg-white/80 p-4 shadow-sm shadow-orange-950/[0.03] sm:p-5 dark:border-white/10 dark:bg-slate-950/30"
            >
              {replyTo && (
                <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-orange-50 px-3 py-2.5 text-sm dark:bg-orange-300/10">
                  <span className="min-w-0 truncate text-orange-950 dark:text-orange-100">
                    Replying to{" "}
                    <span className="font-semibold">
                      {replyTarget?.is_deleted
                        ? "[deleted]"
                        : replyTarget?.display_name || "comment"}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="shrink-0 rounded-lg px-2 py-1 font-semibold text-orange-800 hover:bg-orange-100 focus-visible:outline-2 focus-visible:outline-orange-500 dark:text-orange-200 dark:hover:bg-white/10"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <label htmlFor="gallery-comment" className="sr-only">
                Write a comment
              </label>

              <textarea
                id="gallery-comment"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                maxLength={2000}
                rows={4}
                placeholder={
                  replyTo
                    ? "Write a reply."
                    : "Start up a conversation!"
                }
                className="min-h-28 w-full resize-none rounded-xl border border-amber-100 bg-amber-50/40 px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100/70 dark:border-white/10 dark:bg-slate-950/40 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-orange-300/40 dark:focus:bg-slate-950/70 dark:focus:ring-orange-300/10"
                onKeyDown={(event) => {
                  if (
                    event.key === 'Enter' &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {content.length}/2000
                </span>

                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Press <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">Enter</kbd> to post, <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">Shift + Enter</kbd> for a new line.
                </span>

                <button
                  type="submit"
                  disabled={sending || !content.trim()}
                  className="inline-flex items-center gap-2 rounded-full bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-900/15 transition hover:bg-orange-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-orange-300 dark:text-orange-950 dark:hover:bg-orange-200"
                >
                  {sending
                    ? "Posting..."
                    : replyTo
                      ? "Post reply"
                      : "Post comment"}

                  {!sending && (
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={2}
                    />
                  )}
                </button>
              </div>
            </form>
          ) : authChecked ? (
            <div className="rounded-2xl border border-dashed border-amber-200 bg-white/60 px-5 py-6 text-center dark:border-white/15 dark:bg-white/[0.03]">
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                Join the conversation
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Sign in to post a comment or reply.
              </p>
            </div>
          ) : null}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-300/20 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {error}
            </p>
          )}

          <div className="mt-6">
            {loading ? (
              <div aria-label="Loading comments" className="space-y-3">
                <div className="h-24 animate-pulse rounded-2xl bg-amber-100/70 dark:bg-white/[0.06]" />
                <div className="h-24 animate-pulse rounded-2xl bg-amber-100/50 dark:bg-white/[0.04]" />
              </div>
            ) : commentTree.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-amber-200 bg-white/50 px-5 py-8 text-center dark:border-white/10 dark:bg-white/[0.02]">
                <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-amber-100 text-orange-800 dark:bg-amber-300/10 dark:text-amber-200">
                  <MessageCircle
                    aria-hidden="true"
                    className="size-5"
                    strokeWidth={1.8}
                  />
                </div>

                <p className="mt-3 font-semibold text-slate-800 dark:text-slate-200">
                  Start the conversation
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  There aren’t any comments on this image yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {commentTree.map((comment) => (
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    currentUserId={currentUserId}
                    onReply={setReplyTo}
                    onDelete={deleteComment}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}