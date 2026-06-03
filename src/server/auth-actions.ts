"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { parseLoginFormData, parseSignUpFormData } from "@/lib/auth/validation";
import { recordAppEvent } from "@/server/instrumentation";
import { ensureUserProfile } from "@/server/profiles";
import { createSupabaseServerClient } from "@/server/supabase";

function authRedirect(
  path: string,
  key: "error" | "success",
  message: string
): never {
  const searchParams = new URLSearchParams({
    [key]: message
  });

  redirect(`${path}?${searchParams.toString()}`);
}

export async function loginAction(formData: FormData) {
  const parsed = parseLoginFormData(formData);

  if (!parsed.ok) {
    authRedirect("/login", "error", parsed.error);
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error
  } = await supabase.auth.signInWithPassword(parsed.fields);

  if (error) {
    authRedirect("/login", "error", error.message);
  }

  if (user) {
    const profile = await ensureUserProfile(supabase, user);

    await recordAppEvent({
      authUserId: user.id,
      eventType: "user_logged_in",
      profileId: profile.id
    });
  }

  redirect("/");
}

export async function signUpAction(formData: FormData) {
  const parsed = parseSignUpFormData(formData);

  if (!parsed.ok) {
    authRedirect("/sign-up", "error", parsed.error);
  }

  const headerStore = await headers();
  const origin = headerStore.get("origin") ?? "http://localhost:3000";
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error
  } = await supabase.auth.signUp({
    email: parsed.fields.email,
    options: {
      data: {
        display_name: parsed.fields.displayName
      },
      emailRedirectTo: `${origin}/auth/callback`
    },
    password: parsed.fields.password
  });

  if (error) {
    authRedirect("/sign-up", "error", error.message);
  }

  await recordAppEvent({
    authUserId: user?.id ?? null,
    eventType: "user_signed_up"
  });

  authRedirect(
    "/login",
    "success",
    "Account created. Check your email if confirmation is required, then log in."
  );
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();

  await supabase.auth.signOut();

  redirect("/login");
}
