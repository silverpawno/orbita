import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}

export async function auth() {
  const jar = await cookies();
  return createServerClient(required("NEXT_PUBLIC_SUPABASE_URL"), required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: items => items.forEach(({ name, value, options }) =>
        jar.set(name, value, { ...options, httpOnly: true, sameSite: "lax", secure: process.env.APP_ORIGIN?.startsWith("https://") ?? Boolean(process.env.VERCEL) })),
    },
  });
}

type OrbitaDatabase = {
  public: {
    Tables: Record<never, never>;
    Views: Record<never, never>;
    Functions: Record<string, { Args: Record<string, unknown>; Returns: unknown }>;
  };
};

let serviceClient: ReturnType<typeof createClient<OrbitaDatabase>> | undefined;
export const backend = () => serviceClient ??= createClient<OrbitaDatabase>(required("NEXT_PUBLIC_SUPABASE_URL"), required("SUPABASE_SECRET_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});

export const storage = () => backend().storage;

export function appOrigin(request: Request) {
  const expected = process.env.APP_ORIGIN;
  return expected ? new URL(expected).origin : new URL(request.url).origin;
}
