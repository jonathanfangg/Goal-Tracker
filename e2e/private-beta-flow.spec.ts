import { expect, test } from "@playwright/test";

const testEmail = process.env.E2E_EMAIL;
const testPassword = process.env.E2E_PASSWORD;

function getEasternParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "2-digit",
    second: "2-digit",
    timeZone: "America/New_York",
    year: "numeric"
  });

  const values = Object.fromEntries(
    formatter
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)])
  );

  return {
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    month: values.month,
    second: values.second,
    year: values.year
  };
}

function getCurrentEasternWeekStartDate(date = new Date()) {
  const parts = getEasternParts(date);
  const utcDate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  const daysSinceMonday = (utcDate.getUTCDay() + 6) % 7;

  utcDate.setUTCDate(utcDate.getUTCDate() - daysSinceMonday);

  return utcDate.toISOString().slice(0, 10);
}

function isGoalCreationWindowOpen(date = new Date()) {
  const parts = getEasternParts(date);
  const easternDate = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day)
  );
  const daysSinceMonday = (easternDate.getUTCDay() + 6) % 7;

  if (daysSinceMonday < 3) {
    return true;
  }

  return (
    daysSinceMonday === 3 &&
    (parts.hour < 23 || (parts.hour === 23 && parts.minute <= 59))
  );
}

test.describe("private beta core flow", () => {
  test("logs in, creates a goal, logs photo proof, verifies dashboard/feed/recap, and logs out", async ({
    page
  }) => {
    test.skip(
      !testEmail || !testPassword,
      "Set E2E_EMAIL and E2E_PASSWORD for an approved beta user to run this flow."
    );
    test.skip(
      !isGoalCreationWindowOpen(),
      "Goal creation is only allowed through Thursday 11:59 PM Eastern."
    );

    const weekStartDate = getCurrentEasternWeekStartDate();
    const goalTitle = `E2E Reading ${Date.now()}`;

    await page.goto("/login");
    await page.getByLabel("Email").fill(testEmail!);
    await page.getByLabel("Password").fill(testPassword!);
    await page.getByRole("button", { name: "Log in" }).click();

    await expect(
      page.getByRole("heading", { name: "Group Dashboard" })
    ).toBeVisible();

    await page.goto("/goals");
    await page.getByLabel("Title").fill(goalTitle);
    await page.getByLabel("Category").selectOption("Reading");
    await page.getByLabel("Metric").selectOption("pages");
    await page.getByLabel("Target").fill("1");
    await page.getByLabel("Week start").fill(weekStartDate);
    await page.getByRole("button", { name: "Create goal" }).click();

    await expect(page.getByText("Goal created.")).toBeVisible();
    await expect(page.getByRole("heading", { name: goalTitle })).toBeVisible();

    await page.goto("/log-activity");
    await page
      .getByLabel("Goal")
      .selectOption({ label: `${goalTitle} - Reading` });
    await page.getByLabel("Amount").fill("1");
    await page.getByLabel("Proof photo").setInputFiles({
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
        "base64"
      ),
      mimeType: "image/png",
      name: "proof.png"
    });
    await page.getByLabel("Note").fill("E2E proof log");
    await page.getByRole("button", { name: "Log activity" }).click();

    await expect(page.getByText("Activity logged.")).toBeVisible();
    await expect(page.getByText(goalTitle).first()).toBeVisible();

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Group Dashboard" })
    ).toBeVisible();
    await expect(page.getByText(goalTitle)).toBeVisible();
    await expect(page.getByText("1 / 1 pages")).toBeVisible();

    await page.goto("/feed");
    await expect(
      page.getByRole("heading", { name: "Activity Feed" })
    ).toBeVisible();
    await expect(page.getByText(goalTitle).first()).toBeVisible();

    await page.goto("/recap");
    await expect(
      page.getByRole("heading", { name: "Weekly Recap" })
    ).toBeVisible();

    await page.goto("/goals");
    await page
      .locator("article")
      .filter({ hasText: goalTitle })
      .getByRole("button", { name: "Delete goal" })
      .click();
    await expect(page.getByText("Goal deleted.")).toBeVisible();

    await page.goto("/account");
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
