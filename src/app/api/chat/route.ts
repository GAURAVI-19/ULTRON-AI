import { GoogleGenAI, type Content } from "@google/genai";
import { NextResponse } from "next/server";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const MAX_MESSAGE_LENGTH = 8000;
const MAX_HISTORY_ITEMS = 20;
const MAX_MEMORY_ITEMS = 12;

interface IncomingHistoryItem {
  role?: unknown;
  content?: unknown;
}

interface IncomingMemoryItem {
  key?: unknown;
  summary?: unknown;
}

interface ChatRequestBody {
  message?: unknown;
  prompt?: unknown;
  history?: unknown;
  memoryContext?: unknown;
}

function buildSystemInstruction(memoryItems: { key: string; summary: string }[]): string {
  const baseInstruction =
    "You are ULTRON, a concise, capable, and professional personal AI assistant. Provide clear, accurate, and helpful responses.";

  if (memoryItems.length === 0) {
    return baseInstruction;
  }

  const memoryLines = memoryItems
    .map((item) => `- ${item.key}: ${item.summary}`)
    .join("\n");

  return `${baseInstruction}\n\nSession context notes provided by the user:\n${memoryLines}`;
}

function normalizeHistory(rawHistory: unknown): Content[] {
  if (!Array.isArray(rawHistory)) {
    return [];
  }

  const normalized: Content[] = [];

  for (const entry of rawHistory.slice(-MAX_HISTORY_ITEMS)) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as IncomingHistoryItem;
    if (typeof item.content !== "string") continue;

    const text = item.content.trim();
    if (!text) continue;

    if (item.role === "user") {
      normalized.push({ role: "user", parts: [{ text }] });
    } else if (item.role === "assistant" || item.role === "model") {
      normalized.push({ role: "model", parts: [{ text }] });
    }
  }

  return normalized;
}

function normalizeMemoryContext(rawMemory: unknown): { key: string; summary: string }[] {
  if (!Array.isArray(rawMemory)) {
    return [];
  }

  const normalized: { key: string; summary: string }[] = [];

  for (const entry of rawMemory.slice(0, MAX_MEMORY_ITEMS)) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as IncomingMemoryItem;
    if (typeof item.key !== "string" || typeof item.summary !== "string") continue;

    const key = item.key.trim().slice(0, 80);
    const summary = item.summary.trim().slice(0, 300);
    if (!key || !summary) continue;

    normalized.push({ key, summary });
  }

  return normalized;
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Gemini API key is not configured on the server." },
      { status: 503 },
    );
  }

  let body: ChatRequestBody;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 },
      );
    }
    body = parsed as ChatRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const rawPrompt =
    typeof body.message === "string"
      ? body.message
      : typeof body.prompt === "string"
        ? body.prompt
        : "";

  const message = rawPrompt.trim();
  if (!message) {
    return NextResponse.json(
      { error: "A non-empty message string is required." },
      { status: 400 },
    );
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      {
        error: `Message exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters.`,
      },
      { status: 400 },
    );
  }

  const history = normalizeHistory(body.history);
  const memoryContext = normalizeMemoryContext(body.memoryContext);
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  const contents: Content[] = [
    ...history,
    { role: "user", parts: [{ text: message }] },
  ];

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: buildSystemInstruction(memoryContext),
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      return NextResponse.json(
        { error: "Gemini returned an empty response." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        reply,
        model,
        provider: "gemini",
      },
      { status: 200 },
    );
  } catch (error) {
    const errorStatus =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof (error as { status?: unknown }).status === "number"
        ? (error as { status: number }).status
        : 502;

    console.error(`[api/chat] Gemini request failed (status=${errorStatus})`);

    return NextResponse.json(
      { error: "Failed to generate response from Gemini." },
      { status: errorStatus >= 400 && errorStatus < 600 ? errorStatus : 502 },
    );
  }
}
