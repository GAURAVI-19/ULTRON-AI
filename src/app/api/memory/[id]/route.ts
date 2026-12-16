import { privateJsonResponse, verifyPrivateRequest } from "@/lib/ultron/api-security";
import {
  getMemoryRepository,
  isValidMemoryCategory,
  MemoryStorageError,
  MemoryValidationError,
} from "@/lib/ultron/memory-store";

interface UpdateMemoryBody {
  title?: unknown;
  content?: unknown;
  category?: unknown;
  keywords?: unknown;
}

function handleItemError(error: unknown) {
  if (error instanceof MemoryValidationError) {
    return privateJsonResponse({ error: error.message }, 400);
  }
  if (error instanceof MemoryStorageError) {
    return privateJsonResponse({ error: error.message }, 500);
  }
  return privateJsonResponse({ error: "Unexpected memory service failure." }, 500);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = verifyPrivateRequest(request);
  if (denied) return denied;

  const { id } = await params;

  let body: UpdateMemoryBody;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") {
      return privateJsonResponse({ error: "Request body must be a JSON object." }, 400);
    }
    body = parsed as UpdateMemoryBody;
  } catch {
    return privateJsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  if (body.category !== undefined && !isValidMemoryCategory(body.category)) {
    return privateJsonResponse({ error: "Invalid memory category." }, 400);
  }

  if (body.title !== undefined && typeof body.title !== "string") {
    return privateJsonResponse({ error: "Title must be a string." }, 400);
  }
  if (body.content !== undefined && typeof body.content !== "string") {
    return privateJsonResponse({ error: "Content must be a string." }, 400);
  }

  const keywords = Array.isArray(body.keywords)
    ? body.keywords.filter((item): item is string => typeof item === "string")
    : undefined;

  try {
    const repo = getMemoryRepository();
    const updated = await repo.update(id, {
      title: body.title,
      content: body.content,
      category: body.category,
      keywords,
    });

    if (!updated) {
      return privateJsonResponse({ error: "Memory entry not found." }, 404);
    }

    const stats = await repo.getStats();
    return privateJsonResponse({ entry: updated, stats }, 200);
  } catch (error) {
    return handleItemError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = verifyPrivateRequest(request);
  if (denied) return denied;

  const { id } = await params;

  try {
    const repo = getMemoryRepository();
    const deleted = await repo.remove(id);
    if (!deleted) {
      return privateJsonResponse({ error: "Memory entry not found." }, 404);
    }

    const stats = await repo.getStats();
    return privateJsonResponse({ deleted: true, stats }, 200);
  } catch (error) {
    return handleItemError(error);
  }
}
