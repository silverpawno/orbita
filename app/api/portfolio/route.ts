import { z } from "zod";
import type { Snapshot } from "@/lib/store";
import { body, failure, json, Problem, sameOrigin } from "@/lib/server/http";
import { actor } from "@/lib/server/workspace";
import { rpc } from "@/lib/server/rpc";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const id = z.uuid().parse(new URL(request.url).searchParams.get("id"));
    const snapshot = await rpc<Snapshot | null>("orbita_public_portfolio", { p_id: id });
    if (!snapshot) throw new Problem("not-found", 404);
    return json({ snapshot });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = (await actor())!;
    const action = z.object({ project: z.uuid(), highlights: z.boolean() }).parse(await body(request, 2048));
    const id = await rpc<string>("orbita_publish_portfolio",
      { p_actor: user.id, p_project: action.project, p_highlights: action.highlights });
    return json({ id });
  } catch (error) { return failure(error); }
}
