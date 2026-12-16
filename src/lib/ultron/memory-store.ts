import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  MEMORY_CATEGORIES,
  type MemoryCategory,
  type MemoryEntry,
  type MemoryListQuery,
  type MemoryMutationInput,
  type MemorySource,
  type MemoryStats,
  type MemoryUpdateInput,
} from "./types";

const MAX_TITLE_LENGTH = 80;
const MAX_CONTENT_LENGTH = 600;
const MAX_KEYWORDS = 12;
const MAX_STORED_MEMORIES = 500;

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "that",
  "this",
  "with",
  "from",
  "your",
  "you",
  "are",
  "was",
  "were",
  "have",
  "has",
  "had",
  "what",
  "when",
  "where",
  "which",
  "who",
  "whom",
  "how",
  "why",
  "can",
  "could",
  "should",
  "would",
  "will",
  "about",
  "into",
  "just",
  "like",
  "want",
  "need",
  "please",
  "tell",
  "make",
  "more",
  "some",
  "very",
  "also",
  "than",
  "then",
  "them",
  "they",
  "their",
]);

/**
 * Storage-independent repository contract for ULTRON persistent memories.
 * All operations are asynchronous so this interface can be backed by
 * PostgreSQL, Supabase, Neon, Turso, or any other database without changing
 * API routes or UI components.
 */
export interface MemoryRepository {
  list(query?: MemoryListQuery): Promise<MemoryEntry[]>;
  getById(id: string): Promise<MemoryEntry | null>;
  upsert(
    input: MemoryMutationInput,
  ): Promise<{ entry: MemoryEntry; action: "created" | "updated" | "unchanged" }>;
  update(id: string, input: MemoryUpdateInput): Promise<MemoryEntry | null>;
  remove(id: string): Promise<boolean>;
  clearAll(): Promise<number>;
  retrieveRelevant(prompt: string, limit?: number): Promise<MemoryEntry[]>;
  getStats(): Promise<MemoryStats>;
}

export class MemoryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MemoryValidationError";
  }
}

export class MemoryStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MemoryStorageError";
  }
}

interface PersistedMemoryDocument {
  version: 1;
  entries: MemoryEntry[];
}

const SENSITIVE_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /\bAIza[0-9A-Za-z_-]{20,}\b/, reason: "Google API key detected" },
  { pattern: /\bsk-[A-Za-z0-9_-]{16,}\b/, reason: "Secret API key pattern detected" },
  { pattern: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/, reason: "GitHub token detected" },
  { pattern: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/, reason: "GitHub token detected" },
  { pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, reason: "Slack token detected" },
  { pattern: /\bAKIA[0-9A-Z]{16}\b/, reason: "AWS access key detected" },
  { pattern: /-----BEGIN\s+[A-Z ]*PRIVATE KEY-----/i, reason: "Private key block detected" },
  {
    pattern: /\bBearer\s+[A-Za-z0-9\-._~+/]{16,}=*/i,
    reason: "Bearer authentication token detected",
  },
  {
    pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{8,}\b/,
    reason: "JWT token detected",
  },
  {
    pattern:
      /\b(password|passcode|pin\s*code|secret\s*key|api\s*key|access\s*token|refresh\s*token|private\s*key|client\s*secret|ssn|social\s*security|credit\s*card|cvv)\s*[:=is]+\s*\S+/i,
    reason: "Credentials or sensitive personal identifiers cannot be stored in memory",
  },
  {
    pattern: /\bGEMINI_API_KEY\b\s*=/i,
    reason: "Environment secret assignment cannot be stored in memory",
  },
];

/**
 * Checks whether a string appears to contain credentials, secrets, or tokens.
 * Returns a human-readable rejection reason if blocked, or null when safe.
 */
export function detectSensitiveContent(text: string): string | null {
  for (const rule of SENSITIVE_PATTERNS) {
    if (rule.pattern.test(text)) {
      return rule.reason;
    }
  }
  return null;
}

export function isValidMemoryCategory(value: unknown): value is MemoryCategory {
  return (
    typeof value === "string" &&
    (MEMORY_CATEGORIES as readonly string[]).includes(value)
  );
}

export function normalizeComparableText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractKeywords(title: string, content: string, explicit?: string[]): string[] {
  const tokens = new Set<string>();

  if (Array.isArray(explicit)) {
    for (const item of explicit) {
      if (typeof item !== "string") continue;
      const cleaned = item.trim().toLowerCase().slice(0, 32);
      if (cleaned.length >= 2) {
        tokens.add(cleaned);
      }
    }
  }

  const combined = `${title} ${content}`.toLowerCase();
  const words = combined.match(/[a-z0-9][a-z0-9.+#/-]{1,24}/g) ?? [];
  for (const word of words) {
    if (word.length < 3 || STOP_WORDS.has(word)) continue;
    tokens.add(word);
    if (tokens.size >= MAX_KEYWORDS) break;
  }

  return Array.from(tokens).slice(0, MAX_KEYWORDS);
}

function validateAndSanitizeFields(
  rawTitle: string,
  rawContent: string,
  category: MemoryCategory,
): { title: string; content: string; category: MemoryCategory } {
  const title = rawTitle.trim().replace(/\s+/g, " ");
  const content = rawContent.trim().replace(/\s+/g, " ");

  if (!title) {
    throw new MemoryValidationError("Memory title is required.");
  }
  if (title.length > MAX_TITLE_LENGTH) {
    throw new MemoryValidationError(
      `Memory title cannot exceed ${MAX_TITLE_LENGTH} characters.`,
    );
  }
  if (!content) {
    throw new MemoryValidationError("Memory content is required.");
  }
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new MemoryValidationError(
      `Memory content cannot exceed ${MAX_CONTENT_LENGTH} characters.`,
    );
  }
  if (!isValidMemoryCategory(category)) {
    throw new MemoryValidationError("Invalid memory category.");
  }

  const combinedText = `${title}\n${content}`;
  const sensitiveReason = detectSensitiveContent(combinedText);
  if (sensitiveReason) {
    throw new MemoryValidationError(sensitiveReason);
  }

  return { title, content, category };
}

function sanitizeStoredEntry(raw: unknown): MemoryEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<MemoryEntry>;

  if (
    typeof candidate.id !== "string" ||
    !candidate.id.trim() ||
    typeof candidate.title !== "string" ||
    !candidate.title.trim() ||
    typeof candidate.content !== "string" ||
    !candidate.content.trim() ||
    !isValidMemoryCategory(candidate.category) ||
    typeof candidate.createdAt !== "string" ||
    typeof candidate.updatedAt !== "string"
  ) {
    return null;
  }

  if (detectSensitiveContent(`${candidate.title}\n${candidate.content}`)) {
    return null;
  }

  const source: MemorySource = candidate.source === "extracted" ? "extracted" : "manual";
  const keywords = extractKeywords(
    candidate.title,
    candidate.content,
    Array.isArray(candidate.keywords) ? candidate.keywords : undefined,
  );

  return {
    id: candidate.id.trim(),
    title: candidate.title.trim().slice(0, MAX_TITLE_LENGTH),
    content: candidate.content.trim().slice(0, MAX_CONTENT_LENGTH),
    category: candidate.category,
    keywords,
    source,
    createdAt: candidate.createdAt,
    updatedAt: candidate.updatedAt,
    ...(typeof candidate.lastUsedAt === "string"
      ? { lastUsedAt: candidate.lastUsedAt }
      : {}),
  };
}

function createEmptyCategoryCounts(): Record<MemoryCategory, number> {
  return {
    "Personal Preferences": 0,
    Projects: 0,
    "Career & Goals": 0,
    "Technical Preferences": 0,
    "Important Facts": 0,
    "Custom Memories": 0,
  };
}

function tokenizeQuery(prompt: string): string[] {
  const words = prompt.toLowerCase().match(/[a-z0-9][a-z0-9.+#/-]{1,24}/g) ?? [];
  return Array.from(new Set(words.filter((w) => w.length >= 3 && !STOP_WORDS.has(w))));
}

function scoreMemoryRelevance(entry: MemoryEntry, prompt: string, queryTokens: string[]): number {
  const lowerPrompt = prompt.toLowerCase();
  const titleNorm = entry.title.toLowerCase();
  const contentNorm = entry.content.toLowerCase();
  let score = 0;

  for (const token of queryTokens) {
    if (titleNorm.includes(token)) score += 3;
    if (entry.keywords.some((kw) => kw.includes(token) || token.includes(kw))) score += 2;
    if (contentNorm.includes(token)) score += 1.5;
  }

  // Category intent alignment
  if (
    entry.category === "Technical Preferences" &&
    /\b(code|stack|framework|typescript|react|next|python|api|database|build|deploy|ui|style|css|tailwind)\b/i.test(
      lowerPrompt,
    )
  ) {
    score += 2;
  }
  if (
    entry.category === "Projects" &&
    /\b(project|app|ultron|build|working on|feature|roadmap|repo|architecture)\b/i.test(lowerPrompt)
  ) {
    score += 2;
  }
  if (
    entry.category === "Career & Goals" &&
    /\b(goal|career|plan|learn|focus|target|milestone|priority)\b/i.test(lowerPrompt)
  ) {
    score += 2;
  }
  if (
    entry.category === "Personal Preferences" &&
    /\b(prefer|style|tone|format|concise|detailed|remember|call me|how should)\b/i.test(lowerPrompt)
  ) {
    score += 2;
  }

  // Always give standing Personal Preferences & Important Facts a small relevance signal
  // when the user asks personal/self-referential questions.
  const asksAboutSelf =
    /\b(my|me|i|about me|remember|who am i|what do you know|my preferences|my goal|my project)\b/i.test(
      lowerPrompt,
    );
  if (asksAboutSelf) {
    score += 1.5;
  } else if (entry.category === "Personal Preferences") {
    score += 0.75;
  }

  return score;
}

const fileWriteLocks = new Map<string, Promise<unknown>>();

/**
 * Local JSON file-backed implementation of MemoryRepository.
 *
 * IMPORTANT ARCHITECTURE NOTE:
 * This file-backed repository is intended ONLY for local Node.js development
 * and single-instance local hosting. It is NOT production-safe for Vercel,
 * AWS Lambda, or multi-instance serverless deployments (where filesystems are
 * ephemeral and unshared) or multi-user environments. Swap this implementation
 * with a database-backed MemoryRepository (PostgreSQL, Supabase, Neon, Turso)
 * before deploying to production.
 */
export class FileMemoryRepository implements MemoryRepository {
  private readonly filePath: string;

  constructor(filePath?: string) {
    this.filePath =
      filePath ||
      process.env.ULTRON_MEMORY_FILE?.trim() ||
      path.join(process.cwd(), ".ultron-data", "memories.json");
  }

  private async withLock<T>(operation: () => Promise<T>): Promise<T> {
    const previous = fileWriteLocks.get(this.filePath) ?? Promise.resolve();
    const current = previous.catch(() => undefined).then(operation);
    fileWriteLocks.set(this.filePath, current);
    try {
      return await current;
    } finally {
      if (fileWriteLocks.get(this.filePath) === current) {
        fileWriteLocks.delete(this.filePath);
      }
    }
  }

  private async readDocumentUnlocked(): Promise<PersistedMemoryDocument> {
    let rawText: string;
    try {
      rawText = await fs.readFile(this.filePath, "utf8");
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code?: unknown }).code)
          : "";
      if (code === "ENOENT") {
        return { version: 1, entries: [] };
      }
      throw new MemoryStorageError("Unable to read persistent memory storage.");
    }

    if (!rawText.trim()) {
      return { version: 1, entries: [] };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const backupPath = `${this.filePath}.corrupt-${Date.now()}`;
      try {
        await fs.copyFile(this.filePath, backupPath);
      } catch {
        // Best-effort backup
      }
      throw new MemoryStorageError(
        "Persistent memory file is corrupted. Backed up original file before aborting.",
      );
    }

    if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as { entries?: unknown }).entries)) {
      throw new MemoryStorageError("Persistent memory file has an invalid schema.");
    }

    const sanitizedEntries: MemoryEntry[] = [];
    const seenIds = new Set<string>();
    for (const rawEntry of (parsed as { entries: unknown[] }).entries) {
      const sanitized = sanitizeStoredEntry(rawEntry);
      if (sanitized && !seenIds.has(sanitized.id)) {
        seenIds.add(sanitized.id);
        sanitizedEntries.push(sanitized);
      }
    }

    return {
      version: 1,
      entries: sanitizedEntries,
    };
  }

  private async writeDocumentAtomicUnlocked(doc: PersistedMemoryDocument): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });

    const tempPath = `${this.filePath}.${crypto.randomUUID()}.tmp`;
    const serialized = JSON.stringify(doc, null, 2);

    try {
      await fs.writeFile(tempPath, serialized, { encoding: "utf8" });

      // Atomic replace with brief retry on Windows transient file-lock errors
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          await fs.rename(tempPath, this.filePath);
          return;
        } catch (error) {
          const code =
            typeof error === "object" && error !== null && "code" in error
              ? String((error as { code?: unknown }).code)
              : "";
          if ((code === "EPERM" || code === "EBUSY") && attempt < 2) {
            await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
            continue;
          }
          throw error;
        }
      }
    } catch {
      try {
        await fs.unlink(tempPath);
      } catch {
        // Ignore cleanup failure
      }
      throw new MemoryStorageError("Failed to persist memory data atomically.");
    }
  }

  async list(query?: MemoryListQuery): Promise<MemoryEntry[]> {
    const doc = await this.withLock(() => this.readDocumentUnlocked());
    let entries = [...doc.entries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    if (query?.category && query.category !== "All") {
      entries = entries.filter((entry) => entry.category === query.category);
    }

    const search = query?.search?.trim().toLowerCase();
    if (search) {
      entries = entries.filter(
        (entry) =>
          entry.title.toLowerCase().includes(search) ||
          entry.content.toLowerCase().includes(search) ||
          entry.category.toLowerCase().includes(search) ||
          entry.keywords.some((kw) => kw.includes(search)),
      );
    }

    return entries;
  }

  async getById(id: string): Promise<MemoryEntry | null> {
    const cleanId = id.trim();
    if (!cleanId) return null;
    const doc = await this.withLock(() => this.readDocumentUnlocked());
    return doc.entries.find((entry) => entry.id === cleanId) ?? null;
  }

  async upsert(
    input: MemoryMutationInput,
  ): Promise<{ entry: MemoryEntry; action: "created" | "updated" | "unchanged" }> {
    const { title, content, category } = validateAndSanitizeFields(
      input.title,
      input.content,
      input.category,
    );
    const source: MemorySource = input.source === "extracted" ? "extracted" : "manual";
    const keywords = extractKeywords(title, content, input.keywords);

    return this.withLock(async () => {
      const doc = await this.readDocumentUnlocked();
      const normTitle = normalizeComparableText(title);
      const normContent = normalizeComparableText(content);
      const now = new Date().toISOString();

      // Deduplicate by exact normalized content OR matching category + normalized title
      const existingIndex = doc.entries.findIndex((existing) => {
        const sameContent = normalizeComparableText(existing.content) === normContent;
        const sameCategoryAndTitle =
          existing.category === category &&
          normalizeComparableText(existing.title) === normTitle;
        return sameContent || sameCategoryAndTitle;
      });

      if (existingIndex !== -1) {
        const existing = doc.entries[existingIndex];
        const contentChanged =
          normalizeComparableText(existing.content) !== normContent ||
          existing.category !== category ||
          normalizeComparableText(existing.title) !== normTitle;

        if (!contentChanged) {
          return { entry: existing, action: "unchanged" };
        }

        const updated: MemoryEntry = {
          ...existing,
          title,
          content,
          category,
          keywords,
          source: existing.source === "manual" && source === "extracted" ? "manual" : source,
          updatedAt: now,
        };

        doc.entries[existingIndex] = updated;
        await this.writeDocumentAtomicUnlocked(doc);
        return { entry: updated, action: "updated" };
      }

      if (doc.entries.length >= MAX_STORED_MEMORIES) {
        throw new MemoryValidationError(
          `Memory limit of ${MAX_STORED_MEMORIES} entries reached. Delete older entries first.`,
        );
      }

      const created: MemoryEntry = {
        id: crypto.randomUUID(),
        title,
        content,
        category,
        keywords,
        source,
        createdAt: now,
        updatedAt: now,
      };

      doc.entries.unshift(created);
      await this.writeDocumentAtomicUnlocked(doc);
      return { entry: created, action: "created" };
    });
  }

  async update(id: string, input: MemoryUpdateInput): Promise<MemoryEntry | null> {
    const cleanId = id.trim();
    if (!cleanId) {
      throw new MemoryValidationError("Memory ID is required.");
    }

    return this.withLock(async () => {
      const doc = await this.readDocumentUnlocked();
      const index = doc.entries.findIndex((entry) => entry.id === cleanId);
      if (index === -1) return null;

      const existing = doc.entries[index];
      const nextTitle = input.title !== undefined ? input.title : existing.title;
      const nextContent = input.content !== undefined ? input.content : existing.content;
      const nextCategory = input.category !== undefined ? input.category : existing.category;

      const sanitized = validateAndSanitizeFields(nextTitle, nextContent, nextCategory);
      const normTitle = normalizeComparableText(sanitized.title);
      const normContent = normalizeComparableText(sanitized.content);

      const duplicate = doc.entries.find(
        (other, otherIdx) =>
          otherIdx !== index &&
          (normalizeComparableText(other.content) === normContent ||
            (other.category === sanitized.category &&
              normalizeComparableText(other.title) === normTitle)),
      );

      if (duplicate) {
        throw new MemoryValidationError(
          `A memory matching "${duplicate.title}" already exists.`,
        );
      }

      const updated: MemoryEntry = {
        ...existing,
        title: sanitized.title,
        content: sanitized.content,
        category: sanitized.category,
        keywords: extractKeywords(sanitized.title, sanitized.content, input.keywords),
        updatedAt: new Date().toISOString(),
      };

      doc.entries[index] = updated;
      await this.writeDocumentAtomicUnlocked(doc);
      return updated;
    });
  }

  async remove(id: string): Promise<boolean> {
    const cleanId = id.trim();
    if (!cleanId) return false;

    return this.withLock(async () => {
      const doc = await this.readDocumentUnlocked();
      const initialLength = doc.entries.length;
      doc.entries = doc.entries.filter((entry) => entry.id !== cleanId);
      if (doc.entries.length === initialLength) {
        return false;
      }
      await this.writeDocumentAtomicUnlocked(doc);
      return true;
    });
  }

  async clearAll(): Promise<number> {
    return this.withLock(async () => {
      const doc = await this.readDocumentUnlocked();
      const removedCount = doc.entries.length;
      if (removedCount === 0) return 0;
      doc.entries = [];
      await this.writeDocumentAtomicUnlocked(doc);
      return removedCount;
    });
  }

  async retrieveRelevant(prompt: string, limit = 6): Promise<MemoryEntry[]> {
    const doc = await this.withLock(() => this.readDocumentUnlocked());
    if (doc.entries.length === 0) return [];

    const queryTokens = tokenizeQuery(prompt);
    const scored = doc.entries
      .map((entry) => ({
        entry,
        score: scoreMemoryRelevance(entry, prompt, queryTokens),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.entry.updatedAt.localeCompare(a.entry.updatedAt);
      });

    return scored.slice(0, Math.max(1, Math.min(limit, 12))).map((item) => item.entry);
  }

  async getStats(): Promise<MemoryStats> {
    const doc = await this.withLock(() => this.readDocumentUnlocked());
    const byCategory = createEmptyCategoryCounts();
    for (const entry of doc.entries) {
      byCategory[entry.category] += 1;
    }

    return {
      total: doc.entries.length,
      byCategory,
      storageBackend: "local-json-file",
      productionSafeForServerless: false,
    };
  }
}

let defaultRepository: MemoryRepository | null = null;

/**
 * Returns the active MemoryRepository singleton.
 * Swap FileMemoryRepository for a database-backed repository here when migrating
 * to PostgreSQL, Supabase, Neon, or Turso.
 */
export function getMemoryRepository(): MemoryRepository {
  if (!defaultRepository) {
    defaultRepository = new FileMemoryRepository();
  }
  return defaultRepository;
}
