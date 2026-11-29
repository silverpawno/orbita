import { NextResponse } from "next/server";
import { attachmentURL, uuid } from "@/lib/server/chat";
import { failure, Problem } from "@/lib/server/http";
import { actor } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = (await actor())!;
    const { id } = await params;
    if (!uuid(id)) throw new Problem("not-found", 404);
    const url = await attachmentURL(user.id, id, new URL(request.url).searchParams.has("download"));
    return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
  } catch (error) { return failure(error); }
}
