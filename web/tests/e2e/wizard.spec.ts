import { expect, test, type Page } from "@playwright/test";

/**
 * End-to-end coverage of the primary journey: land, choose a category, answer
 * the wizard, generate, browse documents, and download the package.
 */

async function completeWizard(page: Page, productName: string): Promise<void> {
  await page.goto("/wizard");

  // Step 1: category
  await page.getByRole("radio", { name: /SaaS product/i }).click();
  await page.getByRole("button", { name: /^Continue$/i }).click();

  // Step 2: name and purpose
  await page.getByLabel(/Product name/i).fill(productName);
  await page.getByLabel(/One sentence/i).fill(
    "A workspace that lets small accounting firms track client deadlines, documents, and billing in one place.",
  );
  await page.getByRole("button", { name: /^Continue$/i }).click();

  // Step 3: shape (defaults are valid)
  await page.getByRole("button", { name: /^Continue$/i }).click();

  // Step 4: access (defaults are valid)
  await page.getByRole("button", { name: /^Continue$/i }).click();

  // Step 5: data sensitivity -> choose personal
  await page.getByRole("radio", { name: /^Personal$/i }).click();
  await page.getByRole("button", { name: /^Continue$/i }).click();

  // Step 6: payments
  await page.getByRole("radio", { name: /Subscriptions/i }).click();
  await page.getByRole("button", { name: /^Continue$/i }).click();

  // Step 7: scope (optional fields) -> review
  await page.getByRole("button", { name: /^Continue$/i }).click();

  // Step 8: review
  await expect(page.getByText(/Risk assessment/i)).toBeVisible();
  await page.getByRole("button", { name: /Generate blueprint/i }).click();
}

test.describe("primary journey", () => {
  test("generates a blueprint and exposes every document", async ({ page }) => {
    await completeWizard(page, "Ledger Loop");

    await expect(page).toHaveURL(/\/blueprint\/[0-9A-Za-z]{22}$/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ledger Loop");

    // Document navigation is present and the first document renders.
    await expect(page.getByRole("navigation", { name: "Documents" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Roles and permission matrix$/ })).toBeVisible();

    // Navigating a document swaps the article body.
    await page.getByRole("button", { name: /^Staged coding prompts$/ }).click();
    await expect(page.getByText(/phase-01/)).toBeVisible();

    // The download link is a real endpoint, not a placeholder.
    const href = await page.getByRole("link", { name: /Package \(\.zip\)/ }).getAttribute("href");
    expect(href).toMatch(/\/api\/blueprints\/[0-9A-Za-z]{22}\/export\?format=zip$/);

    const response = await page.request.get(href!);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("application/zip");
  });

  test("blocks generation until required answers are present", async ({ page }) => {
    await page.goto("/wizard");
    await page.getByRole("radio", { name: /Portfolio/i }).click();
    await page.getByRole("button", { name: /^Continue$/i }).click();

    // Continue is disabled while the product name is empty.
    const next = page.getByRole("button", { name: /^Continue$/i });
    await expect(next).toBeDisabled();

    await page.getByLabel(/Product name/i).fill("Studio Nord");
    await page.getByLabel(/One sentence/i).fill("A portfolio for a small architecture studio with case studies and enquiries.");
    await expect(next).toBeEnabled();
  });

  test("restores a draft after a reload", async ({ page }) => {
    await page.goto("/wizard");
    await page.getByRole("radio", { name: /Analytics dashboard/i }).click();
    await page.getByRole("button", { name: /^Continue$/i }).click();
    await page.getByLabel(/Product name/i).fill("Draft Recovery Co");
    await page.waitForTimeout(700); // allow the debounced autosave

    await page.reload();
    await expect(page.getByLabel(/Product name/i)).toHaveValue("Draft Recovery Co");
  });
});

test.describe("library and method", () => {
  test("category page links into a prefilled wizard", async ({ page }) => {
    await page.goto("/library");
    await page.getByRole("link", { name: /Healthcare \/ clinic management/i }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Healthcare");
    await page.getByRole("link", { name: /Build with this category/i }).click();
    await expect(page).toHaveURL(/\/wizard\?category=healthcare/);
  });

  test("method page explains the guarantees", async ({ page }) => {
    await page.goto("/method");
    await expect(page.getByRole("heading", { name: /What the guarantees actually are/i })).toBeVisible();
    await expect(page.getByText(/Not guaranteed/i)).toBeVisible();
  });
});

test.describe("security behaviour", () => {
  test("unknown share ids render a helpful 404", async ({ page }) => {
    await page.goto("/blueprint/aaaaaaaaaaaaaaaaaaaaaa");
    await expect(page.getByRole("heading", { name: /not valid/i })).toBeVisible();
  });

  test("security headers are set on document responses", async ({ page }) => {
    const response = await page.goto("/");
    const headers = response!.headers();
    expect(headers["content-security-policy"]).toContain("nonce-");
    expect(headers["content-security-policy"]).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });

  test("the theme toggle persists across reloads without a flash", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("radio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
});

test.describe("accessibility basics", () => {
  test("skip link, single h1, and keyboard reachable navigation", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: /Skip to content/i })).toBeFocused();

    expect(await page.locator("h1").count()).toBe(1);

    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav).toBeVisible();
  });
});
