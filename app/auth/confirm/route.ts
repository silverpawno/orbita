import { NextResponse } from "next/server";
import { appOrigin, auth } from "@/lib/server/connections";
import { syncProfile } from "@/lib/server/workspace";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const token = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const reset = type === "recovery" || url.searchParams.get("next") === "reset";
  const origin = appOrigin(request);
  const redirect = (path: string) => NextResponse.redirect(new URL(path, origin), {
    status: 303, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
  try {
    const client = await auth();
    const result = token && (type === "email" || type === "signup" || type === "recovery")
      ? await client.auth.verifyOtp({ token_hash: token, type })
      : code ? await client.auth.exchangeCodeForSession(code) : null;
    if (!result?.data.user?.email_confirmed_at || result.error) return redirect("/?auth=invalid-link");
    await syncProfile(result.data.user);
    return redirect(reset ? "/reset/" : "/dashboard/");
  } catch { return redirect("/?auth=invalid-link"); }
}
