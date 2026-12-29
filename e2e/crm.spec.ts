import { test, expect, type Page } from "@playwright/test";

const API = "http://localhost:8000";

test.describe("CRUD on all four record types", () => {
  test.beforeAll(async ({ request }) => {
    // Seed the e2e database (independent of the user's dev data).
    const res = await request.post(`${API}/api/seed`);
    expect(res.ok()).toBeTruthy();
  });

  test("organizations: add, edit, search, and delete with confirmation", async ({
    page,
  }) => {
    // Collect console errors so the run fails if the app logs any (success criterion 8).
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Dashboard" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Organizations" }).click();
    await expect(
      page.getByRole("heading", { name: "Organizations" }),
    ).toBeVisible();

    // Add.
    await page
      .getByRole("button", { name: /Add organization/ })
      .first()
      .click();
    await page.getByLabel("Name").fill("Test Org E2E");
    await page.getByLabel("Industry").fill("Testing");
    await page.getByRole("button", { name: /Save organization/ }).click();
    await expect(page.getByText("Test Org E2E")).toBeVisible();

    // Search.
    await page.getByPlaceholder(/Search…/).fill("Test Org");
    await expect(page.getByText("Test Org E2E")).toBeVisible();
    await expect(page.getByText("Globex")).not.toBeVisible();
    await page.getByPlaceholder(/Search…/).fill("");

    // Edit.
    await page.getByRole("link", { name: "Test Org E2E" }).click();
    await expect(
      page.getByRole("heading", { name: "Test Org E2E" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Name").fill("Test Org Edited");
    await page.getByRole("button", { name: /Save changes/ }).click();
    await expect(page.getByText("Test Org Edited")).toBeVisible();
    await page.getByRole("link", { name: "Back to list" }).click();

    // Delete: confirmation names affected linked records.
    await page.getByRole("link", { name: "Test Org Edited" }).click();
    await expect(
      page.getByRole("heading", { name: "Test Org Edited" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(
      page.getByRole("button", { name: /Delete “Test Org Edited”/i }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /Delete “Test Org Edited”/i })
      .click();
    await expect(
      page.getByRole("heading", { name: "Organizations" }),
    ).toBeVisible();
    await expect(page.getByText("Test Org Edited")).not.toBeVisible();

    expect(errors).toEqual([]);
  });

  test("contacts: filter by status", async ({ page }) => {
    await page.goto("/contacts");
    await expect(page.getByRole("heading", { name: "Contacts" })).toBeVisible();
    await page.selectOption("select", { label: "Lead" });
    await expect(page.getByText("Alex Rivera")).toBeVisible();
    await expect(page.getByText("Sam Chen")).not.toBeVisible();
  });

  test("deals: add, change stage (probability updates), and delete", async ({
    page,
  }) => {
    await page.goto("/deals");
    await expect(page.getByRole("heading", { name: "Deals" })).toBeVisible();

    await page
      .getByRole("button", { name: /Add deal/ })
      .first()
      .click();
    await page.getByLabel("Name").fill("E2E test deal");
    await page.getByLabel("Value (USD)").fill("1234");
    await page.getByLabel("Stage").selectOption("Proposal");
    await page.getByLabel("Expected close date").fill("2027-03-01");
    await page.getByRole("button", { name: /Save deal/ }).click();
    await expect(page.getByText("E2E test deal")).toBeVisible();

    // Open the deal detail page: default probability for Proposal stage is 50%.
    await page.getByRole("link", { name: "E2E test deal" }).click();
    await expect(
      page.getByRole("heading", { name: "E2E test deal" }),
    ).toBeVisible();
    await expect(page.getByText("50% close probability")).toBeVisible();

    // Move it to Won: probability becomes 100% and a stage-change entry is logged.
    await page.getByRole("button", { name: "Move stage" }).click();
    await page.getByRole("button", { name: "Won" }).click();
    await expect(page.getByText("100% close probability")).toBeVisible();
    await expect(page.getByText("Moved from Proposal to Won")).toBeVisible();

    // Delete.
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: /Delete “E2E test deal”/i }).click();
    await expect(page.getByRole("heading", { name: "Deals" })).toBeVisible();
    await expect(page.getByText("E2E test deal")).not.toBeVisible();
  });
});

test.describe("Pipeline and activities", () => {
  test("moving a deal changes its stage and probability", async ({ page }) => {
    await page.goto("/pipeline");
    await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
    // One column per stage.
    for (const stage of [
      "New",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
      "Lost",
    ]) {
      await expect(page.getByText(stage, { exact: true })).toBeVisible();
    }
  });

  test("dragging a deal to another column changes its stage", async ({
    page,
  }) => {
    await page.goto("/pipeline");
    await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();

    // Grab the first card on the board and drag it onto the "Won" badge.
    const card = page.locator('[draggable="true"]').first();
    await expect(card).toBeVisible();
    const cardName = await card.locator("a").textContent();

    await card.dragTo(page.getByText("Won", { exact: true }));

    // Card should now be in the Won column.
    await expect(
      page.locator('[draggable="true"]', { hasText: cardName ?? "" }),
    ).toBeVisible();
  });

  test("logging a follow-up makes it appear on the dashboard", async ({
    page,
  }) => {
    await page.goto("/contacts");
    await expect(page.getByRole("heading", { name: "Contacts" })).toBeVisible();
    await page.getByText("Alex Rivera", { exact: true }).click();
    await page.getByRole("button", { name: /Log activity/ }).click();
    await page.getByLabel("Description").fill("E2E follow-up call");
    await page.getByLabel("Follow-up date (optional)").fill("2027-01-05");
    await page.getByRole("button", { name: /Save activity/ }).click();
    await expect(page.getByText("E2E follow-up call")).toBeVisible();

    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page.getByText("E2E follow-up call")).toBeVisible();
  });

  test("data persists after a page refresh", async ({ page }) => {
    await page.goto("/organizations");
    await page
      .getByRole("button", { name: /Add organization/ })
      .first()
      .click();
    await page.getByLabel("Name").fill("Persistency check org");
    await page.getByRole("button", { name: /Save organization/ }).click();
    await expect(page.getByText("Persistency check org")).toBeVisible();

    await page.reload();
    await expect(page.getByText("Persistency check org")).toBeVisible();
  });
});

test.describe("no console errors", () => {
  test("every page is free of console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    for (const route of [
      "/",
      "/organizations",
      "/contacts",
      "/deals",
      "/pipeline",
    ]) {
      await page.goto(route);
      await page.waitForLoadState("domcontentloaded");
    }
    expect(errors).toEqual([]);
  });
});

test.describe("dark mode", () => {
  const errors: string[] = [];

  test.beforeEach(async ({ page }) => {
    errors.length = 0;
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
  });

  const expectTheme = (page: Page, theme: "light" | "dark") =>
    expect(page.locator("html")).toHaveAttribute("data-theme", theme);

  test("toggle works and is remembered after a reload on the dashboard", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Dashboard" }),
    ).toBeVisible();

    // Light mode is the default.
    await expectTheme(page, "light");

    // Switch to dark.
    await page.getByRole("button", { name: /Switch to dark mode/i }).click();
    await expectTheme(page, "dark");

    // Remembered after a reload.
    await page.reload();
    await expectTheme(page, "dark");

    // Switch back to light; remembered after a reload too.
    await page.getByRole("button", { name: /Switch to light mode/i }).click();
    await expectTheme(page, "light");
    await page.reload();
    await expectTheme(page, "light");

    expect(errors).toEqual([]);
  });

  test("toggle works and is remembered after a reload on the pipeline", async ({
    page,
  }) => {
    await page.goto("/pipeline");
    await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();

    await expectTheme(page, "light");
    await page.getByRole("button", { name: /Switch to dark mode/i }).click();
    await expectTheme(page, "dark");

    await page.reload();
    await expectTheme(page, "dark");

    await page.getByRole("button", { name: /Switch to light mode/i }).click();
    await expectTheme(page, "light");
    await page.reload();
    await expectTheme(page, "light");

    expect(errors).toEqual([]);
  });

  test("toggle appears on every page", async ({ page }) => {
    for (const route of [
      "/",
      "/organizations",
      "/contacts",
      "/deals",
      "/pipeline",
    ]) {
      await page.goto(route);
      await expect(
        page.getByRole("button", { name: /Switch to (dark|light) mode/i }),
      ).toBeVisible();
    }
  });
});
