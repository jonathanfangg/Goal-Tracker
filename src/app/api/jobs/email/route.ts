import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { EMAIL_TYPES, type EmailType } from "@/lib/email/types";
import { getCronSecret } from "@/lib/env";
import { runEmailJob } from "@/server/email/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  let secret: string;

  try {
    secret = getCronSecret();
  } catch {
    return false;
  }

  const tokenBuffer = Buffer.from(token);
  const secretBuffer = Buffer.from(secret);

  return (
    tokenBuffer.length === secretBuffer.length &&
    timingSafeEqual(tokenBuffer, secretBuffer)
  );
}

function parseEmailType(value: string | null): EmailType | null {
  return EMAIL_TYPES.includes(value as EmailType) ? (value as EmailType) : null;
}

async function handle(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = parseEmailType(new URL(request.url).searchParams.get("type"));

  if (!type) {
    return NextResponse.json(
      { error: "Unknown or missing email job type." },
      { status: 400 }
    );
  }

  try {
    const outcome = await runEmailJob(type);

    return NextResponse.json(outcome);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Email job failed."
      },
      { status: 500 }
    );
  }
}

export const GET = handle;
export const POST = handle;
