import { expect, test } from "@playwright/test";

const protectedRoutes = [
  "/",
  "/goals",
  "/log-activity",
  "/feed",
  "/recap",
  "/account"
];

test.describe("public auth experience", () => {
  test("login page has accessible labels and navigation", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Create one" })
    ).toHaveAttribute("href", "/sign-up");
  });

  test("sign-up page has accessible labels and navigation", async ({
    page
  }) => {
    await page.goto("/sign-up");

    await expect(
      page.getByRole("heading", { name: "Create account" })
    ).toBeVisible();
    await expect(page.getByLabel("Display name")).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Create account" })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login"
    );
  });
});

test.describe("protected routes", () => {
  for (const route of protectedRoutes) {
    test(`redirects unauthenticated users from ${route}`, async ({ page }) => {
      await page.goto(route);

      await expect(page).toHaveURL(/\/login/);
      await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
    });
  }
});
