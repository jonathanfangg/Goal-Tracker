import { getEmailConfig } from "@/lib/env";

export type SendEmailInput = {
  html: string;
  subject: string;
  text: string;
  to: string;
};

export type SendEmailResult =
  | { ok: true; providerMessageId: string | null; status: "sent" }
  | { error: string; ok: false; status: "failed" }
  | { ok: false; status: "skipped" };

const RESEND_ENDPOINT = "https://api.resend.com/emails";

// Sends a single email through Resend's REST API. Returns a skipped result
// when notifications are disabled and a failed result on any provider error
// so callers can record the outcome without throwing.
export async function sendEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const config = getEmailConfig();

  if (!config.enabled) {
    return { ok: false, status: "skipped" };
  }

  if (!config.resendApiKey || !config.from) {
    return {
      error: "Email provider is not configured.",
      ok: false,
      status: "failed"
    };
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      body: JSON.stringify({
        from: config.from,
        html: input.html,
        subject: input.subject,
        text: input.text,
        to: input.to
      }),
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        "Content-Type": "application/json"
      },
      method: "POST"
    });

    if (!response.ok) {
      const detail = await response.text();

      return {
        error: `Resend responded ${response.status}: ${detail}`,
        ok: false,
        status: "failed"
      };
    }

    const data = (await response.json()) as { id?: string };

    return {
      ok: true,
      providerMessageId: data.id ?? null,
      status: "sent"
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Unknown email error",
      ok: false,
      status: "failed"
    };
  }
}
