import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getPublicSupabaseEnv, getServiceRoleKey } from "@/lib/env";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const {
    NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey,
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl
  } = getPublicSupabaseEnv();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, options, value }) => {
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Server Components cannot write cookies. Middleware or Route
            // Handlers can refresh the session when cookie writes are allowed.
          }
        });
      }
    }
  });
}

// Bypasses Row Level Security for trusted server-side jobs (e.g. scheduled
// email sends). Never import this from client code; it requires the
// server-only service role key.
export function createSupabaseServiceClient() {
  const { NEXT_PUBLIC_SUPABASE_URL: supabaseUrl } = getPublicSupabaseEnv();

  return createClient(supabaseUrl, getServiceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

export type SupabaseServiceClient = ReturnType<
  typeof createSupabaseServiceClient
>;
