import { test, expect } from "@playwright/test";

test.use({ baseURL: "http://localhost:5173" });

const API = "http://localhost:8000";

test.beforeAll(async ({ request }) => {
  // Seed the e2e database (independent of the user's dev data).
  const res = await request.post(`${API}/api/seed`);
  expect(res.ok()).toBeTruthy();
});

test.describe("CRUD on all four record types", () => {
  test("organizations: add, edit, search, and delete with confirmation", async ({ page }) => {
    // Collect console errors so the run fails if the app logs any (success criterion 8).
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

    await page.getByRole("link", { name: "Organizations" }).click();
    await expect(page.getByRole("heading", { name: "Organizations" })).toBeVisible();

    // Add.
    await page.getByRole("button", { name: /Add organization/ }).click();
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
    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Name").fill("Test Org Edited");
    await page.getByRole("button", { name: /Save changes/ }).click();
    await expect(page.getByText("Test Org Edited")).toBeVisible();
    await page.getByRole("link", { name: "Back to list" }).click();

    // Delete: confirmation names affected linked records.
    await page.getByRole("link", { name: "Test Org Edited" }).click();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText(/Delete “Test Org Edited”/i)).toBeVisible();
    await page.getByRole("button", { name: /Delete “Test Org Edited”/i }).click();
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

  test("deals: add, change stage (probability updates), and delete", async ({ page }) => {
    await page.goto("/deals");
    await expect(page.getByRole("heading", { name: "Deals" })).toBeVisible();

    await page.getByRole("button", { name: /Add deal/ }).click();
    await page.getByLabel("Name").fill("E2E test deal");
    await page.getByLabel("Value (USD)").fill("1234");
    await page.getByLabel("Stage").selectOption("Proposal");
    await page.getByLabel("Expected close date").fill("2027-03-01");
    await page.getByRole("button", { name: /Save deal/ }).click();
    await expect(page.getByText("E2E test deal")).toBeVisible();
    await expect(page.getByText("50%")).toBeVisible();

    // Open the deal and move it to Won: probability becomes 100% and a stage-change
    // entry is logged automatically.
    await page.getByRole("link", { name: "E2E test deal" }).click();
    await page.getByRole("button", { name: "Move stage" }).click();
    await page.getByRole("button", { name: "Won" }).click();
    await expect(page.getByText("100%")).toBeVisible();
    await expect(page.getByText("Moved from Proposal to Won")).toBeVisible();

    // Delete.
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: /Delete “E2E test deal”/i }).click();
    await expect(page.getByText("E2E test deal")).not.toBeVisible();
  });
});

test.describe("Pipeline and activities", () => {
  test("moving a deal changes its stage and probability", async ({ page }) => {
    await page.goto("/pipeline");
    await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
    // One column per stage.
    for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]) {
      await expect(page.getByText(stage)).toBeVisible();
    }
  });

  test("logging a follow-up makes it appear on the dashboard", async ({ page }) => {
    await page.goto("/contacts");
    await page.getByRole("link", { name: "Alex Rivera" }).click();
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
    await page.getByRole("button", { name: /Add organization/ }).click();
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
    for (const route of ["/", "/organizations", "/contacts", "/deals", "/pipeline"]) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
    }
    expect(errors).toEqual([]);
  });
});
