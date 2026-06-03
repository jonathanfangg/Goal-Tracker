const requiredPublicEnvKeys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY"
] as const;

type RequiredPublicEnvKey = (typeof requiredPublicEnvKeys)[number];

type PublicSupabaseEnv = Record<RequiredPublicEnvKey, string>;

export function getPublicSupabaseEnv(): PublicSupabaseEnv {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  };

  const missingKeys = requiredPublicEnvKeys.filter((key) => !env[key]);

  if (missingKeys.length > 0) {
    throw new Error(
      `Missing required Supabase environment variables: ${missingKeys.join(", ")}`
    );
  }

  return {
    NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL!,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  };
}

export function getServiceRoleKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!key) {
    throw new Error(
      "Missing required environment variable: SUPABASE_SERVICE_ROLE_KEY"
    );
  }

  return key;
}

export type EmailConfig = {
  appBaseUrl: string;
  enabled: boolean;
  from: string;
  resendApiKey: string;
};

export function getEmailConfig(): EmailConfig {
  return {
    appBaseUrl: process.env.APP_BASE_URL ?? "",
    enabled: process.env.ENABLE_EMAIL_NOTIFICATIONS === "true",
    from: process.env.EMAIL_FROM ?? "",
    resendApiKey: process.env.RESEND_API_KEY ?? ""
  };
}

export function getCronSecret(): string {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    throw new Error("Missing required environment variable: CRON_SECRET");
  }

  return secret;
}
