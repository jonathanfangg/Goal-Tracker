const requiredPublicEnvKeys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY"
] as const;

type RequiredPublicEnvKey = (typeof requiredPublicEnvKeys)[number];

type PublicSupabaseEnv = Record<RequiredPublicEnvKey, string>;

function readEnvValue(key: RequiredPublicEnvKey): string | undefined {
  return process.env[key];
}

export function getPublicSupabaseEnv(): PublicSupabaseEnv {
  const missingKeys = requiredPublicEnvKeys.filter((key) => !readEnvValue(key));

  if (missingKeys.length > 0) {
    throw new Error(
      `Missing required Supabase environment variables: ${missingKeys.join(", ")}`
    );
  }

  return {
    NEXT_PUBLIC_SUPABASE_URL: readEnvValue("NEXT_PUBLIC_SUPABASE_URL")!,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: readEnvValue(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY"
    )!
  };
}
