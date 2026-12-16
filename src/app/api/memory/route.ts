import { NextRequest } from "next/server";
import { privateJsonResponse, verifyPrivateRequest } from "@/lib/ultron/api-security";
import {
  getMemoryRepository,
  isValidMemoryCategory,
  MemoryStorageError,
  MemoryValidationError,
} from "@/lib/ultron/memory-store";
import type { MemoryCategory } from "@/lib/ultron/types";

interface CreateMemoryBody {
  title?: unknown;
  content?: unknown;
  category?: unknown;
  keywords?: unknown;
  source?: unknown;
}

interface ClearMemoryBody {
  confirm?: unknown;
}

function handleMemoryRouteError(error: unknown) {
  if (error instanceof MemoryValidationError) {
    return privateJsonResponse({ error: error.message }, 400);
  }
  if (error instanceof MemoryStorageError) {
    return privateJsonResponse({ error: error.message }, 500);
  }
  return privateJsonResponse({ error: "Unexpected memory service failure." }, 500);
}

export async function GET(request: NextRequest) {
  const denied = verifyPrivateRequest(request);
  if (denied) return denied;

  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  const rawCategory = request.nextUrl.searchParams.get("category");

  let category: MemoryCategory | "All" | undefined;
  if (rawCategory && rawCategory !== "All") {
    if (!isValidMemoryCategory(rawCategory)) {
      return privateJsonResponse({ error: "Invalid category filter." }, 400);
    }
    category = rawCategory;
  }

  try {
    const repo = getMemoryRepository();
    const [entries, stats] = await Promise.all([
      repo.list({ search, category }),
      repo.getStats(),
    ]);
    return privateJsonResponse({ entries, stats }, 200);
  } catch (error) {
    return handleMemoryRouteError(error);
  }
}

export async function POST(request: Request) {
  const denied = verifyPrivateRequest(request);
  if (denied) return denied;

  let body: CreateMemoryBody;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") {
      return privateJsonResponse({ error: "Request body must be a JSON object." }, 400);
    }
    body = parsed as CreateMemoryBody;
  } catch {
    return privateJsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const title = typeof body.title === "string" ? body.title : "";
  const content = typeof body.content === "string" ? body.content : "";
  const category = body.category;

  if (!isValidMemoryCategory(category)) {
    return privateJsonResponse({ error: "A valid memory category is required." }, 400);
  }

  const keywords = Array.isArray(body.keywords)
    ? body.keywords.filter((item): item is string => typeof item === "string")
    : undefined;

  try {
    const repo = getMemoryRepository();
    const result = await repo.upsert({
      title,
      content,
      category,
      keywords,
      source: body.source === "extracted" ? "extracted" : "manual",
    });
    const stats = await repo.getStats();

    return privateJsonResponse(
      {
        entry: result.entry,
        action: result.action,
        stats,
      },
      result.action === "created" ? 201 : 200,
    );
  } catch (error) {
    return handleMemoryRouteError(error);
  }
}

export async function DELETE(request: NextRequest) {
  const denied = verifyPrivateRequest(request);
  if (denied) return denied;

  const queryConfirm = request.nextUrl.searchParams.get("confirm") === "true";
  let bodyConfirm = false;

  if (!queryConfirm) {
    try {
      const parsed: unknown = await request.json();
      if (parsed && typeof parsed === "object") {
        bodyConfirm = (parsed as ClearMemoryBody).confirm === true;
      }
    } catch {
      bodyConfirm = false;
    }
  }

  if (!queryConfirm && !bodyConfirm) {
    return privateJsonResponse(
      { error: "Explicit confirmation (confirm: true) is required to clear all memories." },
      400,
    );
  }

  try {
    const repo = getMemoryRepository();
    const clearedCount = await repo.clearAll();
    const stats = await repo.getStats();
    return privateJsonResponse({ clearedCount, stats }, 200);
  } catch (error) {
    return handleMemoryRouteError(error);
  }
}
