import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/session";

/**
 * GET /files/:id — sends the browser to a 60-second signed download link.
 * The lookup runs with the viewer's session, so RLS decides access; a file
 * the viewer can't see is a 404, the same as one that doesn't exist.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", request.url));
  const { fileId } = await params;
  const url = await session.repo.getDownloadUrl(fileId);
  if (!url) {
    const reason = session.mode === "demo" ? "Demo mode doesn't store file contents." : "This file isn't available.";
    return new NextResponse(reason, { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  }
  return NextResponse.redirect(url, { status: 303, headers: { "cache-control": "no-store" } });
}
