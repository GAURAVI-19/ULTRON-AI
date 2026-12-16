import { detectSensitiveContent } from "./memory-store";
import type { MemoryCategory, MemoryMutationInput } from "./types";

const MAX_EXTRACTED_PER_TURN = 3;

const TECH_HINT_REGEX =
  /\b(typescript|javascript|python|next\.?js|react|tailwind|node\.?js|postgres|postgresql|supabase|neon|sqlite|prisma|docker|git|github|vscode|linux|windows|api|sdk|llm|gemini|css|html|sql|rust|go)\b/i;

const PROJECT_HINT_REGEX =
  /\b(project|app|application|dashboard|command center|ultron|repository|repo|website|platform|startup|tool|agent)\b/i;

const GOAL_HINT_REGEX =
  /\b(goal|career|objective|aim|milestone|roadmap|become|prepare|learning|target|ship|launch)\b/i;

function inferCategory(clause: string, defaultCategory: MemoryCategory): MemoryCategory {
  if (GOAL_HINT_REGEX.test(clause)) return "Career & Goals";
  if (PROJECT_HINT_REGEX.test(clause)) return "Projects";
  if (TECH_HINT_REGEX.test(clause)) return "Technical Preferences";
  return defaultCategory;
}

function buildShortTitle(clause: string, fallbackPrefix: string): string {
  const cleaned = clause
    .replace(/^(please\s+)?(remember\s+that|remember|keep\s+in\s+mind\s+that|note\s+that)\s+/i, "")
    .replace(/^(i\s+prefer|i\s+am\s+working\s+on|i'm\s+working\s+on|i\s+am\s+building|i'm\s+building|my\s+goal\s+is|my\s+current\s+project\s+is)\s+/i, "")
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean).slice(0, 5);
  if (words.length === 0) return fallbackPrefix;
  const rawTitle = words.join(" ").replace(/[.,;:!?]+$/, "");
  const capitalized = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);
  return `${fallbackPrefix}: ${capitalized}`.slice(0, 80);
}

function isAmbiguousOrQuestion(clause: string): boolean {
  const trimmed = clause.trim();
  if (trimmed.length < 10) return true;

  // Reject questions unless preceded by explicit "remember" instruction
  if (trimmed.endsWith("?") && !/^remember\b/i.test(trimmed)) {
    return true;
  }

  if (
    /^(what|who|where|when|why|how|can|could|would|should|do|does|did|is|are|will)\b/i.test(
      trimmed,
    )
  ) {
    return true;
  }

  // Reject vague statements like "I prefer that" or "remember this"
  if (
    /^(remember\s+(this|that|it)|i\s+prefer\s+(this|that|it)|my\s+goal\s+is\s+(this|that|it))$/i.test(
      trimmed,
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Conservatively extracts explicit, high-signal user memories from a chat prompt.
 * Never extracts every message, ambiguous chatter, questions, or sensitive credentials.
 */
export function extractExplicitMemories(message: string): MemoryMutationInput[] {
  const trimmed = message.trim();
  if (!trimmed || trimmed.length < 10) return [];
  if (detectSensitiveContent(trimmed) !== null) return [];

  const clauses = trimmed
    .split(/[\n.!]+/)
    .map((part) => part.trim())
    .filter((part) => part.length >= 10);

  const candidates: MemoryMutationInput[] = [];

  for (const clause of clauses) {
    if (candidates.length >= MAX_EXTRACTED_PER_TURN) break;
    if (isAmbiguousOrQuestion(clause)) continue;

    // 1. Explicit "remember" / "keep in mind" / "don't forget" instructions
    const rememberMatch = clause.match(
      /^(?:please\s+)?(?:remember(?:\s+that)?|keep\s+in\s+mind(?:\s+that)?|don'?t\s+forget(?:\s+that)?)\s+(.{6,})$/i,
    );
    if (rememberMatch?.[1]) {
      const body = rememberMatch[1].trim();
      const category = inferCategory(body, "Important Facts");
      candidates.push({
        title: buildShortTitle(body, "Remember"),
        content: body,
        category,
        source: "extracted",
      });
      continue;
    }

    // 2. Explicit goals ("my goal is ...", "I aim to ...")
    const goalMatch = clause.match(
      /^(?:my\s+(?:main\s+|primary\s+|long-term\s+)?goal\s+is(?:\s+to)?|i(?:'m|\s+am)\s+aiming\s+to|i\s+want\s+to\s+achieve)\s+(.{6,})$/i,
    );
    if (goalMatch?.[1]) {
      candidates.push({
        title: buildShortTitle(goalMatch[1], "Goal"),
        content: clause,
        category: "Career & Goals",
        source: "extracted",
      });
      continue;
    }

    // 3. Explicit active project ("I am working on ...", "I'm building ...", "my current project is ...")
    const projectMatch = clause.match(
      /^(?:i(?:'m|\s+am)\s+(?:currently\s+)?(?:working\s+on|building|developing)|my\s+(?:current\s+)?project\s+is)\s+(.{4,})$/i,
    );
    if (projectMatch?.[1]) {
      candidates.push({
        title: buildShortTitle(projectMatch[1], "Project"),
        content: clause,
        category: "Projects",
        source: "extracted",
      });
      continue;
    }

    // 4. Explicit preferences & assistant instructions ("I prefer ...", "always ...", "never ...", "my favorite ... is ...")
    const preferenceMatch = clause.match(
      /^(?:i\s+(?:strongly\s+)?prefer|my\s+(?:preferred|favorite)\s+[a-z\s]{2,24}\s+is|please\s+always|always\s+respond|never\s+use|call\s+me)\s+(.{4,})$/i,
    );
    if (preferenceMatch?.[1]) {
      const isTech = TECH_HINT_REGEX.test(clause);
      candidates.push({
        title: buildShortTitle(
          preferenceMatch[1],
          isTech ? "Tech Preference" : "Preference",
        ),
        content: clause,
        category: isTech ? "Technical Preferences" : "Personal Preferences",
        source: "extracted",
      });
      continue;
    }

    // 5. Explicit technical stack declaration ("my tech stack is ...", "I use TypeScript / Next.js ...")
    const techMatch = clause.match(
      /^(?:my\s+(?:tech\s+)?stack\s+is|i\s+(?:primarily\s+)?use)\s+(.{4,})$/i,
    );
    if (techMatch?.[1] && TECH_HINT_REGEX.test(clause)) {
      candidates.push({
        title: buildShortTitle(techMatch[1], "Tech Stack"),
        content: clause,
        category: "Technical Preferences",
        source: "extracted",
      });
      continue;
    }

    // 6. Explicit identity/role/location fact ("my name is ...", "I work as ...", "my timezone is ...")
    const factMatch = clause.match(
      /^(?:my\s+name\s+is|i\s+work\s+(?:as|at)|my\s+timezone\s+is|i\s+am\s+based\s+in)\s+(.{2,})$/i,
    );
    if (factMatch?.[1]) {
      candidates.push({
        title: buildShortTitle(factMatch[1], "Fact"),
        content: clause,
        category: "Important Facts",
        source: "extracted",
      });
    }
  }

  return candidates;
}
