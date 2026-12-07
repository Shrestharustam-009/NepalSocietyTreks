"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Edit3,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import type { SiteFaqDTO } from "@/lib/types";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";

const PRESET_CATEGORIES = [
  "General",
  "Planning & Seasons",
  "Safety & Altitude",
  "Permits & Logistics",
  "Booking & Payments",
  "Gear & Crew",
];

const INPUT_CLS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15";

const LABEL_CLS =
  "block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5";

export default function AdminFaqsClient({
  admin,
  permissions,
  canWrite,
  initialFaqs,
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWrite: boolean;
  initialFaqs: SiteFaqDTO[];
}) {
  const router = useRouter();
  const [faqs, setFaqs] = useState<SiteFaqDTO[]>(initialFaqs);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("General");
  const [answer, setAnswer] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const publishedCount = useMemo(
    () => faqs.filter((f) => f.isPublished).length,
    [faqs]
  );

  const categories = useMemo(() => {
    return Array.from(
      new Set(faqs.map((f) => f.category.trim()).filter(Boolean))
    ).sort();
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((f) => {
      if (catFilter !== "all" && f.category !== catFilter) return false;
      if (!q) return true;
      return `${f.question} ${f.answer} ${f.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [faqs, query, catFilter]);

  function resetForm() {
    setEditingId(null);
    setQuestion("");
    setCategory("General");
    setAnswer("");
    setIsPublished(true);
  }

  function startEdit(faq: SiteFaqDTO) {
    setEditingId(faq.id);
    setQuestion(faq.question);
    setCategory(faq.category);
    setAnswer(faq.answer);
    setIsPublished(faq.isPublished);
    setFeedback(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canWrite) return;
    setFeedback(null);

    if (question.trim().length < 5) {
      setFeedback({
        type: "error",
        text: "Question must be at least 5 characters.",
      });
      return;
    }
    if (answer.trim().length < 10) {
      setFeedback({
        type: "error",
        text: "Answer must be at least 10 characters.",
      });
      return;
    }

    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/admin/faqs/${editingId}`
        : "/api/admin/faqs";
      const method = editingId ? "PATCH" : "POST";

      const res = await authFetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.trim(),
          answer: answer.trim(),
          category: category.trim() || "General",
          isPublished,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        faq?: SiteFaqDTO;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.faq) {
        throw new Error(json.error || "Unable to save FAQ.");
      }

      if (editingId) {
        setFaqs((prev) =>
          prev.map((item) => (item.id === editingId ? json.faq! : item))
        );
        setFeedback({
          type: "success",
          text: `Updated FAQ "${json.faq.question}".`,
        });
      } else {
        setFaqs((prev) => [...prev, json.faq!]);
        setFeedback({
          type: "success",
          text: `Created FAQ "${json.faq.question}" on the homepage.`,
        });
      }

      resetForm();
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Save failed.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(faq: SiteFaqDTO) {
    if (!canWrite) return;
    setBusyId(faq.id);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/faqs/${faq.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !faq.isPublished }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        faq?: SiteFaqDTO;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.faq) {
        throw new Error(json.error || "Unable to update visibility.");
      }
      setFaqs((prev) =>
        prev.map((item) => (item.id === faq.id ? json.faq! : item))
      );
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to toggle visibility.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleReorder(index: number, delta: -1 | 1) {
    if (!canWrite) return;
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= faqs.length) return;
    const current = faqs[index];
    const swapWith = faqs[targetIdx];
    setBusyId(current.id);
    setFeedback(null);

    try {
      const [resA, resB] = await Promise.all([
        authFetch(`/api/admin/faqs/${current.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: targetIdx + 1 }),
        }),
        authFetch(`/api/admin/faqs/${swapWith.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: index + 1 }),
        }),
      ]);
      const [jsonA, jsonB] = await Promise.all([resA.json(), resB.json()]);
      if (!resA.ok || !resB.ok || !jsonA.ok || !jsonB.ok) {
        throw new Error("Unable to reorder FAQs.");
      }
      setFaqs((prev) => {
        const next = [...prev];
        next[index] = jsonB.faq;
        next[targetIdx] = jsonA.faq;
        return next;
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Reorder failed.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(faq: SiteFaqDTO) {
    if (!canWrite) return;
    setBusyId(faq.id);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/faqs/${faq.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to delete FAQ.");
      }
      setFaqs((prev) => prev.filter((item) => item.id !== faq.id));
      if (editingId === faq.id) resetForm();
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        text: `Deleted FAQ "${faq.question}".`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Homepage FAQs"
      subtitle="Create, categorize, reorder, and publish Frequently Asked Questions displayed below Traveler Reviews on the homepage."
      actions={
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87] transition-colors"
        >
          <span>Preview Homepage</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total FAQs
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {faqs.length}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-[#104b87]">
            <HelpCircle className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Published on Homepage
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
              {publishedCount}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <Eye className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Hidden
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">
              {faqs.length - publishedCount}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
            <EyeOff className="h-5 w-5" />
          </span>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" && <Check className="h-4 w-4 shrink-0" />}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
        {/* Left: Add / Edit Form */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              {editingId ? "Edit FAQ" : "Add New FAQ"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-[#104b87] hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {!canWrite ? (
            <p className="text-xs text-slate-500">
              Your role has read-only access to FAQs.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="faq-question" className={LABEL_CLS}>
                  Question *
                </label>
                <input
                  id="faq-question"
                  type="text"
                  required
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., How far in advance should I book?"
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label htmlFor="faq-category" className={LABEL_CLS}>
                  Category
                </label>
                <input
                  id="faq-category"
                  type="text"
                  list="faq-category-presets"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="General"
                  className={INPUT_CLS}
                />
                <datalist id="faq-category-presets">
                  {PRESET_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="faq-answer" className={LABEL_CLS}>
                  Answer *
                </label>
                <textarea
                  id="faq-answer"
                  required
                  rows={5}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Write a clear, helpful answer for travelers..."
                  className={INPUT_CLS}
                />
              </div>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 cursor-pointer">
                <span className="text-xs font-semibold text-slate-800">
                  Published on Homepage
                </span>
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-[#104b87]"
                />
              </label>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2.5 text-sm font-semibold text-white shadow-xs disabled:opacity-60 cursor-pointer transition-colors"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editingId ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save FAQ"
                    : "Create FAQ"}
                </span>
              </button>
            </form>
          )}
        </section>

        {/* Right: FAQs List */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search questions or answers..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-[#104b87] focus:outline-none"
              />
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              aria-label="Filter FAQs by category"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#104b87] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {faqs.length === 0
                ? "No FAQs created yet. Add your first question on the left."
                : "No FAQs matched your search filter."}
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredFaqs.map((faq) => {
                const fullIndex = faqs.findIndex((item) => item.id === faq.id);
                const isBusy = busyId === faq.id;
                const isConfirmingDelete = confirmDeleteId === faq.id;

                return (
                  <div
                    key={faq.id}
                    data-admin-faq-row={faq.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#faf5e8] border border-[#e5d5b3] px-2.5 py-0.5 text-[11px] font-semibold text-[#b7791f]">
                          {faq.category}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            faq.isPublished
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {faq.isPublished ? "Published" : "Hidden"}
                        </span>
                      </div>

                      <h3 className="font-heading text-sm font-bold text-slate-900 leading-snug">
                        {faq.question}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {faq.answer}
                      </p>
                    </div>

                    {canWrite && (
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy || fullIndex <= 0}
                          onClick={() => handleReorder(fullIndex, -1)}
                          title="Move up"
                          aria-label={`Move FAQ up`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-400 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || fullIndex >= faqs.length - 1}
                          onClick={() => handleReorder(fullIndex, 1)}
                          title="Move down"
                          aria-label={`Move FAQ down`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-400 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTogglePublish(faq)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                            faq.isPublished
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {faq.isPublished ? "Published" : "Hidden"}
                        </button>

                        <button
                          type="button"
                          onClick={() => startEdit(faq)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>

                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(faq)}
                              className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
                            >
                              {isBusy ? "Deleting..." : "Confirm"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs text-slate-500 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(faq.id)}
                            aria-label="Delete FAQ"
                            className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
