"use client";

import { useMemo, useState } from "react";
import {
  MEMORY_CATEGORIES,
  type MemoryCategory,
  type MemoryEntry,
  type MemoryMutationInput,
  type MemoryPersistenceStatus,
  type MemoryUpdateInput,
} from "@/lib/ultron/types";
import { IconAlert, IconMemory } from "./icons";

interface MemoryPanelProps {
  entries: MemoryEntry[];
  status: MemoryPersistenceStatus;
  error: string | null;
  autoExtractionEnabled: boolean;
  onToggleAutoExtraction: () => void;
  onDismissError: () => void;
  onRefresh: () => void;
  onCreateMemory: (input: MemoryMutationInput) => Promise<boolean>;
  onUpdateMemory: (id: string, input: MemoryUpdateInput) => Promise<boolean>;
  onDeleteMemory: (id: string) => Promise<void>;
  onClearAllMemories: () => Promise<void>;
}

const CATEGORY_BADGE_TONES: Record<MemoryCategory, string> = {
  "Personal Preferences": "border-violet-400/30 bg-violet-500/15 text-violet-200",
  Projects: "border-cyan-400/30 bg-cyan-400/15 text-cyan-200",
  "Career & Goals": "border-indigo-400/30 bg-indigo-500/15 text-indigo-200",
  "Technical Preferences": "border-sky-400/30 bg-sky-400/15 text-sky-200",
  "Important Facts": "border-teal-400/30 bg-teal-400/15 text-teal-200",
  "Custom Memories": "border-slate-400/25 bg-[#0B1020]/80 text-slate-200",
};

function formatDateBadge(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MemoryPanel({
  entries,
  status,
  error,
  autoExtractionEnabled,
  onToggleAutoExtraction,
  onDismissError,
  onRefresh,
  onCreateMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearAllMemories,
}: MemoryPanelProps) {
  const [titleInput, setTitleInput] = useState("");
  const [categoryInput, setCategoryInput] = useState<MemoryCategory>("Personal Preferences");
  const [contentInput, setContentInput] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<MemoryCategory | "All">("All");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState<MemoryCategory>("Custom Memories");
  const [editContent, setEditContent] = useState("");

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categoryCounts = useMemo(() => {
    const counts: Record<MemoryCategory, number> = {
      "Personal Preferences": 0,
      Projects: 0,
      "Career & Goals": 0,
      "Technical Preferences": 0,
      "Important Facts": 0,
      "Custom Memories": 0,
    };
    for (const entry of entries) {
      counts[entry.category] += 1;
    }
    return counts;
  }, [entries]);

  const activeCategoryCount = useMemo(
    () => Object.values(categoryCounts).filter((count) => count > 0).length,
    [categoryCounts],
  );

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (selectedCategory !== "All" && entry.category !== selectedCategory) {
        return false;
      }
      if (!query) return true;
      return (
        entry.title.toLowerCase().includes(query) ||
        entry.content.toLowerCase().includes(query) ||
        entry.category.toLowerCase().includes(query) ||
        entry.keywords.some((kw) => kw.includes(query))
      );
    });
  }, [entries, searchQuery, selectedCategory]);

  const handleCreateSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!titleInput.trim() || !contentInput.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const ok = await onCreateMemory({
      title: titleInput.trim(),
      content: contentInput.trim(),
      category: categoryInput,
      source: "manual",
    });
    setIsSubmitting(false);

    if (ok) {
      setTitleInput("");
      setContentInput("");
    }
  };

  const startEditing = (entry: MemoryEntry) => {
    setEditingId(entry.id);
    setEditTitle(entry.title);
    setEditCategory(entry.category);
    setEditContent(entry.content);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditTitle("");
    setEditContent("");
  };

  const handleSaveEdit = async (id: string) => {
    if (!editTitle.trim() || !editContent.trim() || busyId) return;
    setBusyId(id);
    const ok = await onUpdateMemory(id, {
      title: editTitle.trim(),
      category: editCategory,
      content: editContent.trim(),
    });
    setBusyId(null);
    if (ok) {
      cancelEditing();
    }
  };

  const handleDelete = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    await onDeleteMemory(id);
    setBusyId(null);
    if (editingId === id) {
      cancelEditing();
    }
  };

  const handleConfirmClearAll = async () => {
    setIsSubmitting(true);
    await onClearAllMemories();
    setIsSubmitting(false);
    setConfirmClearOpen(false);
    cancelEditing();
  };

  const statusPill =
    status === "loading"
      ? { label: "Loading", tone: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200" }
      : status === "saving"
        ? { label: "Saving", tone: "border-violet-400/35 bg-violet-500/15 text-violet-200" }
        : status === "error"
          ? { label: "Attention", tone: "border-amber-400/35 bg-amber-400/10 text-amber-200" }
          : { label: "Persistent", tone: "border-cyan-400/35 bg-cyan-400/15 text-cyan-200" };

  return (
    <div className="space-y-6">
      <section aria-label="Persistent Memory Management" className="glass-panel rounded-3xl p-6 sm:p-7">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-400/10 pb-5">
          <div className="flex items-start gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15 text-cyan-300">
              <IconMemory className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base font-semibold text-[#F1F5F9]">
                  Persistent Memory Core
                </h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${statusPill.tone}`}
                >
                  {statusPill.label}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#94A3B8]">
                {entries.length} {entries.length === 1 ? "memory" : "memories"} across{" "}
                {activeCategoryCount} active {activeCategoryCount === 1 ? "category" : "categories"} • Server-side JSON store (local Node.js dev only)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={autoExtractionEnabled}
              aria-label="Toggle automatic memory extraction from chat"
              onClick={onToggleAutoExtraction}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                autoExtractionEnabled
                  ? "border-cyan-400/35 bg-cyan-400/10 text-cyan-100"
                  : "border-slate-400/20 bg-[#111A2E]/85 text-[#94A3B8]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  autoExtractionEnabled ? "bg-cyan-400 shadow-[0_0_8px_#22D3EE]" : "bg-slate-500"
                }`}
              />
              <span>Auto-Extract: {autoExtractionEnabled ? "On" : "Off"}</span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={status === "loading"}
              className="rounded-xl border border-slate-400/15 bg-[#111A2E]/85 px-3 py-2 text-xs font-medium text-[#94A3B8] transition-all hover:border-cyan-400/35 hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-45"
            >
              Refresh
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              disabled={entries.length === 0 || isSubmitting || status === "loading"}
              className="rounded-xl border border-slate-400/15 bg-[#111A2E]/85 px-3.5 py-2 text-xs font-medium text-[#94A3B8] transition-all hover:border-amber-400/40 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Clear All
            </button>
          </div>
        </div>

        {/* Local Dev Storage Notice */}
        <div
          role="note"
          className="mt-4 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 px-4 py-3 text-[11px] leading-relaxed text-[#94A3B8]"
        >
          <strong className="font-mono uppercase tracking-wider text-cyan-300">
            Storage Scope:
          </strong>{" "}
          Saved server-side in <code className="font-mono text-slate-200">.ultron-data/memories.json</code> with atomic file writes for local Node.js development (not production-safe for serverless/Vercel or multi-user deployments). Credentials, API keys, and passwords are automatically blocked.
        </div>

        {/* Clear All Confirmation Banner */}
        {confirmClearOpen && (
          <div
            role="alertdialog"
            aria-label="Confirm clear all memories"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-xs text-amber-100"
          >
            <div className="flex items-start gap-2.5">
              <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Permanently delete all <strong>{entries.length}</strong> saved memories? This cannot be undone.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="rounded-xl border border-slate-400/25 bg-[#111A2E] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-slate-300/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                disabled={isSubmitting}
                className="rounded-xl border border-amber-400/50 bg-amber-500/25 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50"
              >
                {isSubmitting ? "Clearing..." : "Confirm Clear All"}
              </button>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-400/10 p-3.5 text-xs text-amber-200"
          >
            <div className="flex items-start gap-2.5">
              <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-amber-200/80 hover:text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Add Memory Form */}
        <form onSubmit={handleCreateSubmit} className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label
              htmlFor="memory-title"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]"
            >
              Title
            </label>
            <input
              id="memory-title"
              type="text"
              value={titleInput}
              onChange={(event) => setTitleInput(event.target.value)}
              placeholder="e.g. Preferred Frontend Stack"
              maxLength={80}
              className="h-10 w-full rounded-xl border border-slate-400/15 bg-[#0B1020]/85 px-3.5 text-sm text-[#F1F5F9] placeholder:text-slate-500 transition-colors focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="memory-category"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]"
            >
              Category
            </label>
            <div className="relative flex items-center">
              <select
                id="memory-category"
                value={categoryInput}
                onChange={(event) => setCategoryInput(event.target.value as MemoryCategory)}
                className="w-full appearance-none rounded-xl border border-slate-400/15 bg-[#0B1020]/85 py-2.5 pl-3.5 pr-9 text-xs leading-5 text-[#F1F5F9] transition-colors focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
              >
                {MEMORY_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <svg
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute right-3 h-4 w-4 text-[#94A3B8]"
              >
                <path
                  d="M6 8l4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="memory-content"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]"
            >
              Memory Detail
            </label>
            <input
              id="memory-content"
              type="text"
              value={contentInput}
              onChange={(event) => setContentInput(event.target.value)}
              placeholder="Preference, goal, project, or fact..."
              maxLength={600}
              className="h-10 w-full rounded-xl border border-slate-400/15 bg-[#0B1020]/85 px-3.5 text-sm text-[#F1F5F9] placeholder:text-slate-500 transition-colors focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={!titleInput.trim() || !contentInput.trim() || isSubmitting}
              className="h-10 w-full rounded-xl border border-cyan-400/35 bg-gradient-to-r from-violet-600 to-cyan-500 px-4 text-xs font-semibold uppercase tracking-wider text-white shadow-[0_8px_22px_-8px_rgba(34,211,238,0.55)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:border-slate-400/20 disabled:bg-[#111A2E] disabled:bg-none disabled:text-[#94A3B8] disabled:shadow-none"
            >
              {isSubmitting ? "Saving..." : "Store"}
            </button>
          </div>
        </form>

        {/* Search & Category Filter */}
        <div className="mt-6 space-y-3 border-t border-slate-400/10 pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <label htmlFor="memory-search" className="sr-only">
                Search saved memories
              </label>
              <input
                id="memory-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search memories by title, detail, or keyword..."
                className="h-10 w-full rounded-xl border border-slate-400/15 bg-[#0B1020]/85 px-3.5 text-xs text-[#F1F5F9] placeholder:text-slate-500 transition-colors focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
              />
            </div>

            <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
              Showing {filteredEntries.length} of {entries.length}
            </span>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter memories by category">
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              aria-pressed={selectedCategory === "All"}
              className={`rounded-xl border px-3 py-1.5 text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                selectedCategory === "All"
                  ? "border-cyan-400/40 bg-gradient-to-r from-violet-500/20 to-cyan-400/20 text-[#F1F5F9]"
                  : "border-slate-400/15 bg-[#111A2E]/80 text-[#94A3B8] hover:border-slate-400/30 hover:text-[#F1F5F9]"
              }`}
            >
              All ({entries.length})
            </button>
            {MEMORY_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
                className={`rounded-xl border px-3 py-1.5 text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  selectedCategory === category
                    ? "border-cyan-400/40 bg-gradient-to-r from-violet-500/20 to-cyan-400/20 text-[#F1F5F9]"
                    : "border-slate-400/15 bg-[#111A2E]/80 text-[#94A3B8] hover:border-slate-400/30 hover:text-[#F1F5F9]"
                }`}
              >
                {category} ({categoryCounts[category]})
              </button>
            ))}
          </div>
        </div>

        {/* Memory List */}
        <div className="mt-5 space-y-3">
          {status === "loading" && entries.length === 0 ? (
            <div className="rounded-2xl border border-slate-400/15 bg-[#0B1020]/55 p-6 text-center text-xs text-[#94A3B8]">
              Loading persistent memories from server store...
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-400/20 bg-[#0B1020]/55 p-6 text-center text-xs text-[#94A3B8]">
              {entries.length === 0
                ? 'No memories saved yet. Add one above or tell ULTRON something explicit in chat (e.g., "Remember that I prefer TypeScript").'
                : "No memories match the active search or category filter."}
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const isEditing = editingId === entry.id;
              const isRowBusy = busyId === entry.id;

              return (
                <article
                  key={entry.id}
                  className="rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4 transition-colors hover:border-violet-400/30"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor={`edit-title-${entry.id}`}
                            className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]"
                          >
                            Title
                          </label>
                          <input
                            id={`edit-title-${entry.id}`}
                            type="text"
                            value={editTitle}
                            onChange={(event) => setEditTitle(event.target.value)}
                            maxLength={80}
                            className="h-9 w-full rounded-xl border border-slate-400/20 bg-[#0B1020] px-3 text-xs text-[#F1F5F9] focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`edit-cat-${entry.id}`}
                            className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]"
                          >
                            Category
                          </label>
                          <select
                            id={`edit-cat-${entry.id}`}
                            value={editCategory}
                            onChange={(event) =>
                              setEditCategory(event.target.value as MemoryCategory)
                            }
                            className="h-9 w-full rounded-xl border border-slate-400/20 bg-[#0B1020] px-3 text-xs text-[#F1F5F9] focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
                          >
                            {MEMORY_CATEGORIES.map((category) => (
                              <option key={category} value={category}>
                                {category}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-content-${entry.id}`}
                          className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]"
                        >
                          Content
                        </label>
                        <textarea
                          id={`edit-content-${entry.id}`}
                          rows={2}
                          value={editContent}
                          onChange={(event) => setEditContent(event.target.value)}
                          maxLength={600}
                          className="w-full rounded-xl border border-slate-400/20 bg-[#0B1020] p-3 text-xs text-[#F1F5F9] focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          disabled={isRowBusy}
                          className="rounded-xl border border-slate-400/20 bg-[#0B1020] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(entry.id)}
                          disabled={!editTitle.trim() || !editContent.trim() || isRowBusy}
                          className="rounded-xl border border-cyan-400/35 bg-gradient-to-r from-violet-600 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-45"
                        >
                          {isRowBusy ? "Saving..." : "Save Changes"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-cyan-300">
                            {entry.title}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${CATEGORY_BADGE_TONES[entry.category]}`}
                          >
                            {entry.category}
                          </span>
                          <span className="rounded-md border border-slate-400/15 bg-[#0B1020]/70 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#94A3B8]">
                            {entry.source === "extracted" ? "Auto" : "Manual"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#F1F5F9]/90">
                          {entry.content}
                        </p>
                        <p className="mt-2 font-mono text-[10px] text-[#94A3B8]">
                          Updated {formatDateBadge(entry.updatedAt)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditing(entry)}
                          disabled={Boolean(busyId)}
                          className="rounded-lg border border-slate-400/20 bg-[#151F35] px-2.5 py-1.5 text-[11px] font-medium text-[#F1F5F9] transition-colors hover:border-cyan-400/40 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-45"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(entry.id)}
                          disabled={isRowBusy}
                          className="rounded-lg border border-slate-400/20 bg-[#151F35] px-2.5 py-1.5 text-[11px] font-medium text-[#94A3B8] transition-colors hover:border-amber-400/45 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-45"
                        >
                          {isRowBusy ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
