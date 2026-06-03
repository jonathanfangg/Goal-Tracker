import { NextResponse } from "next/server";

import { ensureUserProfile } from "@/server/profiles";
import { createSupabaseServerClient } from "@/server/supabase";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error
    } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      if (user) {
        await ensureUserProfile(supabase, user);
      }

      return NextResponse.redirect(new URL("/", requestUrl.origin));
    }
  }

  return NextResponse.redirect(
    new URL(
      "/login?error=Unable%20to%20confirm%20your%20account.",
      requestUrl.origin
    )
  );
}
