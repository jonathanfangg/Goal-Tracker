import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const root = process.cwd();

function readProjectFile(path: string) {
  return readFileSync(join(root, path), "utf8");
}

function listFiles(directory: string): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap(
    (entry) => {
      const path = `${directory}/${entry.name}`;

      return entry.isDirectory() ? listFiles(path) : [path];
    }
  );
}

describe("private beta readiness", () => {
  it("documents every production environment variable without allowing local env commits", () => {
    const envExample = readProjectFile(".env.example");
    const gitignore = readProjectFile(".gitignore");

    [
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
      "RESEND_API_KEY",
      "EMAIL_FROM",
      "ENABLE_EMAIL_NOTIFICATIONS",
      "APP_BASE_URL",
      "CRON_SECRET"
    ].forEach((key) => {
      expect(envExample).toContain(`${key}=`);
    });

    expect(gitignore).toContain(".env");
    expect(gitignore).toContain(".env.*");
    expect(gitignore).toContain("!.env.example");
  });

  it("keeps service-role access out of client and component code", () => {
    const unsafeFiles = listFiles("src").filter((path) => {
      if (!path.endsWith(".ts") && !path.endsWith(".tsx")) {
        return false;
      }

      if (path.startsWith("src/server/") || path === "src/lib/env.ts") {
        return false;
      }

      return readProjectFile(path).includes("createSupabaseServiceClient");
    });

    expect(unsafeFiles).toEqual([]);
  });

  it("keeps proof photos private and served through signed URLs", () => {
    const storageMigration = readProjectFile(
      "supabase/migrations/20260603000200_enable_rls_and_storage.sql"
    );
    const activityLogs = readProjectFile("src/server/activity-logs.ts");

    expect(storageMigration).toContain("'proof-photos'");
    expect(storageMigration).toContain("public");
    expect(storageMigration).toContain("false");
    expect(storageMigration).toContain(
      'create policy "proof_photos_select_approved_group_members"'
    );
    expect(activityLogs).toContain(".createSignedUrl(path, 60 * 60)");
  });

  it("protects scheduled email jobs and deduplicates successful sends", () => {
    const emailRoute = readProjectFile("src/app/api/jobs/email/route.ts");
    const emailEvents = readProjectFile("src/server/email/email-events.ts");
    const schemaMigration = readProjectFile(
      "supabase/migrations/20260603000100_create_app_schema.sql"
    );

    expect(emailRoute).toContain("timingSafeEqual");
    expect(emailRoute).toContain("getCronSecret");
    expect(emailEvents).toContain('.eq("status", "sent")');
    expect(schemaMigration).toContain(
      "unique (user_id, group_id, email_type, week_start_date)"
    );
  });
});
