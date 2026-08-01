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

test("a training session assigns timing and exposes a page-per-card PDF", async ({ page }) => {
  await page.goto("/sessions");
  await page.getByRole("button", { name: /^Aggiungi / }).first().click();
  const duration = page.getByRole("spinbutton", { name: /Durata in minuti/i });
  await duration.fill("18");
  await expect(page.getByText("18", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Vedi scheda" })).toBeVisible();
  const pdfButton = page.getByRole("button", { name: "PDF allenamento" });
  await expect(pdfButton).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent("download"), pdfButton.click()]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
});

test("the authoring tool creates, saves and exports an editable visual card", async ({ page }) => {
  await page.goto("/authoring");
  await expect(page.getByRole("heading", { name: "Crea una nuova scheda" })).toBeVisible();
  await page.getByLabel("Titolo").fill("Nuova proposta visuale");
  await page.getByLabel("Durata (min)").fill("20");
  await page.getByRole("button", { name: "Giocatore" }).click();
  await page.getByLabel("Testo o sigla").fill("P1");
  await expect(page.locator(".authoring-canvas [data-widget-id]")).toHaveCount(2);
  await page.getByRole("button", { name: "Salva scheda" }).click();
  await expect(page.getByRole("heading", { name: "Nuova proposta visuale" })).toBeVisible();
  await expect(page.locator(".authored-diagram")).toBeVisible();
  await expect(page.getByText("Creata in ABC Volley Studio")).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Esporta" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("nuova-proposta-visuale.pdf");
  await page.getByRole("link", { name: "Modifica" }).click();
  await expect(page.getByRole("heading", { name: "Modifica la scheda" })).toBeVisible();
  await expect(page.getByLabel("Titolo")).toHaveValue("Nuova proposta visuale");
});

test("archived training sessions feed filtered statistics and co-occurrences", async ({ page }) => {
  await page.goto("/sessions");
  await page.getByLabel("Nome squadra").fill("Squadra Test");
  await page.getByLabel("Allenatore").fill("Coach Test");
  await page.getByLabel("Data e ora").fill("2026-08-10T18:30");
  await page.getByLabel("Campionato").fill("Serie Test");
  await page.getByRole("spinbutton", { name: "Palleggiatore", exact: true }).fill("2");
  const addButtons = page.getByRole("button", { name: /^Aggiungi / });
  await addButtons.nth(0).click();
  await addButtons.nth(1).click();
  await expect(page.locator(".session-item")).toHaveCount(2);
  const archive = page.getByRole("button", { name: "Salva in archivio" });
  await expect(archive).toBeEnabled();
  await archive.click();
  await page.waitForURL("**/archive");
  await expect(page.getByRole("heading", { name: "Archivio" })).toBeVisible();
  await expect(page.getByRole("article").getByText("Squadra Test", { exact: true })).toBeVisible();
  await page.getByLabel("Nome squadra").selectOption("Squadra Test");
  await expect(page.locator(".archive-card")).toHaveCount(1);

  await page.reload();
  await expect(page.getByRole("article").getByText("Squadra Test", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Statistiche" }).first().click();
  await expect(page.getByRole("heading", { name: "Statistiche" })).toBeVisible();
  await expect(page.locator(".horizontal-bar")).toHaveCount(2);
  await expect(page.locator(".chord-diagram")).toBeVisible();
});

test("theory and exercises can be explored in both directions", async ({ page }) => {
  await page.goto("/theory-exercises");
  await expect(page.getByRole("heading", { name: "Teoria ed esercizi" })).toBeVisible();
  await expect(page.locator(".theory-link").first()).toBeVisible();
  await page.locator(".theory-side-list").getByRole("button", { name: /Drill to Feel/ }).click();
  await expect(page.locator(".exercise-side-list button").first()).toBeVisible();
  await page.locator(".exercise-side-list button").first().click();
  await expect(page).toHaveURL(/card=/);
  await page.getByRole("link", { name: "Apri la scheda" }).click();
  await expect(page.getByText("Riferimenti al libro")).toBeVisible();

  await page.goto("/");
  await page.getByLabel("Riferimento al libro").selectOption("proposal-drill-to-feel");
  await expect(page.locator(".card-tile").first()).toBeVisible();
  await expect(page.locator(".card-tile")).not.toHaveCount(261);
});
