import { expect, test } from "@playwright/test";

test("catalog, detail and methodology are available", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Schede per allenare/i })).toBeVisible();
  await expect(page.locator(".card-tile")).toHaveCount(261);
  await expect(page.getByText("NOI NON CADIAMO", { exact: true }).first()).toBeVisible();
  await page.locator(".card-tile h2 a").first().click();
  await expect(page.getByRole("button", { name: /Esporta/i })).toBeVisible();
  await page.getByRole("link", { name: "Metodo ABC" }).first().click();
  await expect(page.getByText("Act · Breathe · Connect")).toBeVisible();
});

test("the interface switches between Italian and English", async ({ page }) => {
  await page.goto("/");
  await page.locator(".language-select select:visible, .mobile-language-select select:visible").selectOption("en");
  await expect(page.getByRole("heading", { name: /Training cards built/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "ABC Method" }).first()).toBeVisible();
  await page.getByRole("link", { name: "ABC Method" }).first().click();
  await expect(page.getByText("Before · During · After")).toBeVisible();
  await expect(page.getByText("Error amplification", { exact: true })).toBeVisible();
});

test("review page compares structured data with a source preview", async ({ page }) => {
  await page.goto("/review");
  await expect(page.getByRole("heading", { name: "Revisione delle importazioni" })).toBeVisible();
  await expect(page.getByText("Fonte visiva")).toBeVisible();
  await expect(page.getByText("Campi normalizzati")).toBeVisible();
});
