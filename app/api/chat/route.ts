import { z } from "zod";
import { cursorPattern, history, inbox, readThrough, send } from "@/lib/server/chat";
import { body, failure, json, Problem, sameOrigin } from "@/lib/server/http";
import { actor } from "@/lib/server/workspace";

const key = z.string().min(6).max(120);
const cursor = z.string().regex(cursorPattern);
const sendData = z.object({ room: key, id: z.uuid(), message: z.string().trim().max(1600) });
const receipt = z.object({ room: key, cursor });

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = (await actor())!;
    const params = new URL(request.url).searchParams;
    const room = params.get("room");
    if (!room) return json({ threads: await inbox(user.id) });
    const before = params.get("before"), after = params.get("after");
    if (before && after) throw new Problem("invalid");
    return json(await history(user.id, key.parse(room), before ? cursor.parse(before) : undefined, after ? cursor.parse(after) : undefined));
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = (await actor())!;
    if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      if (Number(request.headers.get("content-length") ?? 0) > 3_250_000) throw new Problem("too-large", 413);
      const form = await request.formData();
      const input = sendData.parse({ room: form.get("room"), id: form.get("id"), message: form.get("message") });
      const entry = form.get("file");
      const file = entry instanceof File ? entry : undefined;
      if (!file && !input.message) throw new Problem("invalid");
      return json({ item: await send(user.id, input.room, input.id, input.message, file, form.get("photo") === "1") });
    }
    const input = receipt.parse(await body(request, 4096));
    await readThrough(user.id, input.room, input.cursor);
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
