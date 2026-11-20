"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type RuleAction = "remove_terms" | "block_comment";

type AutomodRule = {
  filter_id: string;
  name: string;
  enabled: boolean;
  action: RuleAction;
  terms: string[];
  updated_at: string;
};

export default function AutoModPage() {
  const [rules, setRules] = useState<AutomodRule[]>([]);
  const [categoryName, setCategoryName] = useState("");
  const [categoryAction, setCategoryAction] =
    useState<RuleAction>("block_comment");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRules = useCallback(async () => {
    setError("");

    try {
      const response = await fetch("/api/automod");
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not load AutoMod categories.");
      }

      setRules(result.rules ?? []);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load AutoMod categories.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/automod", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: categoryName,
          action: categoryAction,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not create the category.");
      }

      setCategoryName("");
      setSuccess("Category created.");
      await loadRules();
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "Could not create the category.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function addTerm(
    event: FormEvent<HTMLFormElement>,
    filterId: string,
  ) {
    event.preventDefault();
    const form = event.currentTarget;
    const term = String(new FormData(form).get("term") ?? "");

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/automod", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: "add_term",
          filterId,
          term,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not add the term.");
      }

      form.reset();
      setSuccess("Term added.");
      await loadRules();
    } catch (addError) {
      setError(
        addError instanceof Error ? addError.message : "Could not add the term.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeTerm(filterId: string, term: string) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/automod", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: "remove_term",
          filterId,
          term,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not remove the term.");
      }

      setSuccess("Term removed.");
      await loadRules();
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Could not remove the term.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateCategory(
    filterId: string,
    update:
      | { operation: "set_enabled"; enabled: boolean }
      | { operation: "set_action"; action: RuleAction },
  ) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/automod", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filterId, ...update }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not update the category.");
      }

      setSuccess("Category updated.");
      await loadRules();
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Could not update the category.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(rule: AutomodRule) {
    if (
      !window.confirm(
        `Delete the "${rule.name}" category and all its terms?`,
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/automod", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filterId: rule.filter_id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not delete the category.");
      }

      setSuccess("Category deleted.");
      await loadRules();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete the category.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
        AutoMod
      </h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">
        Create categories and manage the terms checked in comments.
      </p>

      <form
        onSubmit={createCategory}
        className="mt-8 space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
      >
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Add a category
        </h2>

        <div>
          <label
            htmlFor="category-name"
            className="mb-1 block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Category name
          </label>
          <input
            id="category-name"
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            maxLength={40}
            required
            placeholder="For example: Spoilers"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="category-action"
            className="mb-1 block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            When a term matches
          </label>
          <select
            id="category-action"
            value={categoryAction}
            onChange={(event) =>
              setCategoryAction(event.target.value as RuleAction)
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="block_comment">Block the whole comment</option>
            <option value="remove_terms">Remove the matching term</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving || !categoryName.trim()}
          className="rounded-lg bg-orange-700 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : "Create category"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      {success && (
        <p className="mt-4 text-sm text-green-700 dark:text-green-300">
          {success}
        </p>
      )}

      {loading ? (
        <p className="mt-8 text-slate-500 dark:text-slate-400">
          Loading categories...
        </p>
      ) : rules.length === 0 ? (
        <p className="mt-8 text-slate-600 dark:text-slate-300">
          There are no AutoMod categories yet.
        </p>
      ) : (
        <div className="mt-8 space-y-5">
          {rules.map((rule) => (
            <section
              key={rule.filter_id}
              className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {rule.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {rule.terms.length}{" "}
                    {rule.terms.length === 1 ? "term" : "terms"}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void updateCategory(rule.filter_id, {
                      operation: "set_enabled",
                      enabled: !rule.enabled,
                    })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200"
                >
                  {rule.enabled ? "Enabled · Turn off" : "Disabled · Turn on"}
                </button>
              </div>

              <div className="mt-4">
                <label
                  htmlFor={`action-${rule.filter_id}`}
                  className="mb-1 block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Matching action
                </label>
                <select
                  id={`action-${rule.filter_id}`}
                  value={rule.action}
                  disabled={saving}
                  onChange={(event) =>
                    void updateCategory(rule.filter_id, {
                      operation: "set_action",
                      action: event.target.value as RuleAction,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="block_comment">Block the whole comment</option>
                  <option value="remove_terms">Remove matching terms</option>
                </select>
              </div>

              <form
                onSubmit={(event) => void addTerm(event, rule.filter_id)}
                className="mt-4 flex flex-col gap-2 sm:flex-row"
              >
                <label className="sr-only" htmlFor={`term-${rule.filter_id}`}>
                  Add a word or phrase to {rule.name}
                </label>
                <input
                  id={`term-${rule.filter_id}`}
                  name="term"
                  maxLength={100}
                  required
                  placeholder="Add a word or phrase"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-orange-700 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add term
                </button>
              </form>

              {rule.terms.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  No terms in this category yet.
                </p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {rule.terms.map((term) => (
                    <li
                      key={`${rule.filter_id}-${term}`}
                      className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800"
                    >
                      <span className="break-all text-sm text-slate-800 dark:text-slate-200">
                        {term}
                      </span>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          void removeTerm(rule.filter_id, term)
                        }
                        className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-950"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={() => void deleteCategory(rule)}
                className="mt-5 rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-50 dark:border-red-400/30 dark:text-red-300"
              >
                Delete category
              </button>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}