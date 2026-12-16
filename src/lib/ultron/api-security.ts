import { NextResponse } from "next/server";

const PRIVATE_NO_STORE_HEADERS = {
  "Cache-Control": "no-store, private, max-age=0",
};

export function privateJsonResponse(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: PRIVATE_NO_STORE_HEADERS,
  });
}

/**
 * Guards private ULTRON API routes against cross-origin browser access and
 * enforces optional ULTRON_ACCESS_TOKEN when configured on the server.
 */
export function verifyPrivateRequest(request: Request): NextResponse | null {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return privateJsonResponse(
          { error: "Cross-origin access to private memory endpoints is forbidden." },
          403,
        );
      }
    } catch {
      return privateJsonResponse({ error: "Invalid request origin." }, 403);
    }
  }

  const configuredToken = process.env.ULTRON_ACCESS_TOKEN?.trim();
  if (configuredToken) {
    const authHeader = request.headers.get("authorization") ?? "";
    const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const headerToken = request.headers.get("x-ultron-token")?.trim() ?? "";

    if (bearerToken !== configuredToken && headerToken !== configuredToken) {
      return privateJsonResponse(
        { error: "Unauthorized access to ULTRON memory endpoints." },
        401,
      );
    }
  }

  return null;
}
