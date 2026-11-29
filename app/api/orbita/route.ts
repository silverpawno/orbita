import { commandSchema } from "@/lib/commands";
import { execute } from "@/lib/server/commands";
import { body, failure, json, sameOrigin } from "@/lib/server/http";
import { actor, snapshot, syncProfile, workspace } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await actor(false);
    if (user) await syncProfile(user);
    return json({ db: snapshot(await workspace(), user?.id ?? null) });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = (await actor())!;
    const command = commandSchema.parse(await body(request));
    return json(await execute(user.id, command));
  } catch (error) { return failure(error); }
}
