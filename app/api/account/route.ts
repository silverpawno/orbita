import { z } from "zod";
import { appOrigin, auth } from "@/lib/server/connections";
import { body, failure, json, Problem, sameOrigin } from "@/lib/server/http";
import { assertActive, snapshot, syncProfile, workspace } from "@/lib/server/workspace";
import { normalizeHandle, validHandle } from "@/lib/store";

const email = z.email().max(254);
const password = z.string().min(8).max(128);
const input = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("login"), email, password }),
  z.object({ mode: z.literal("register"), email, password, name: z.string().trim().min(1).max(42), telegram: z.string().max(33),
    role: z.enum(["tech", "design", "business"]), intent: z.enum(["idea", "team"]) }),
  z.object({ mode: z.literal("logout") }),
  z.object({ mode: z.literal("recover"), email }),
  z.object({ mode: z.literal("reset"), password }),
]);

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const action = input.parse(await body(request, 4096));
    const client = await auth();
    if (action.mode === "logout") {
      const result = await client.auth.signOut({ scope: "local" });
      if (result.error) throw result.error;
      return json({ db: snapshot(await workspace(), null) });
    }
    if (action.mode === "recover") {
      const redirectTo = new URL("/auth/confirm/?next=reset", appOrigin(request)).href;
      const { error } = await client.auth.resetPasswordForEmail(action.email, { redirectTo });
      if (error && (error.status ?? 0) >= 500) throw error;
      if (error?.status === 429) throw new Problem("slow-down", 429);
      return json({ sent: true });
    }
    if (action.mode === "reset") {
      const { data } = await client.auth.getUser();
      if (!data.user) throw new Problem("unauthenticated", 401);
      assertActive(await workspace(), data.user.id);
      const { error } = await client.auth.updateUser({ password: action.password });
      if (error) throw new Problem("reset-failed");
      return json({ updated: true });
    }
    if (action.mode === "register") {
      const telegram = normalizeHandle(action.telegram);
      if (!validHandle(telegram) || telegram.startsWith("orbita_demo_")) throw new Problem("handle");
      const state = await workspace();
      if (state.accounts.some(user => user.telegram === telegram)) throw new Problem("handle", 409);
      const result = await client.auth.signUp({
        email: action.email, password: action.password,
        options: {
          emailRedirectTo: new URL("/auth/confirm/", appOrigin(request)).href,
          data: { name: action.name, telegram, role: action.role, intent: action.intent },
        },
      });
      if (result.error?.status === 429) throw new Problem("slow-down", 429);
      if (result.error) throw new Problem("signup-failed");
      if (!result.data.session || !result.data.user?.email_confirmed_at) return json({ confirmation: true });
      await syncProfile(result.data.user);
      return json({ db: snapshot(await workspace(), result.data.user.id) });
    }
    const result = await client.auth.signInWithPassword({ email: action.email, password: action.password });
    if (result.error?.status === 429) throw new Problem("slow-down", 429);
    if (result.error?.code === "email_not_confirmed") throw new Problem("confirm-email", 403);
    if (!result.data.user?.email_confirmed_at || result.error) throw new Problem("credentials", 401);
    await syncProfile(result.data.user);
    const state = await workspace();
    if (state.accounts.find(user => user.id === result.data.user.id)?.blocked) {
      await client.auth.signOut({ scope: "local" });
      throw new Problem("account-blocked", 403);
    }
    return json({ db: snapshot(state, result.data.user.id) });
  } catch (error) { return failure(error); }
}
