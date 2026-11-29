import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { appOrigin } from "./connections";

export class Problem extends Error {
  constructor(public code: string, public status = 400) { super(code); }
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, {
  status, headers: { "Cache-Control": "private, no-store" },
});

export function sameOrigin(request: Request) {
  if (request.headers.get("origin") !== appOrigin(request)) throw new Problem("forbidden", 403);
}

export async function body(request: Request, max = 560_000) {
  if (Number(request.headers.get("content-length") ?? 0) > max) throw new Problem("too-large", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new Problem("invalid");
  const decoder = new TextDecoder();
  let length = 0, value = "";
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    length += chunk.value.byteLength;
    if (length > max) {
      await reader.cancel();
      throw new Problem("too-large", 413);
    }
    value += decoder.decode(chunk.value, { stream: true });
  }
  try { return JSON.parse(value + decoder.decode()) as unknown; }
  catch { throw new Problem("invalid"); }
}

export function failure(error: unknown) {
  if (error instanceof Problem) return json({ error: error.code }, error.status);
  if (error instanceof ZodError) return json({ error: "invalid" }, 400);
  console.error("ORBITA request failed", error instanceof Error ? error.message : error);
  return json({ error: "unavailable" }, 503);
}
