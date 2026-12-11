import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SCAN_ID = "3f2b8f8e-2f4a-4b8e-9a51-0d2b6f1e7c11";

const base = {
  id: SCAN_ID,
  domain: "tuempresa.es",
  score: null,
  scoresByArea: null,
  error: null,
  createdAt: "2026-10-22T10:00:00.000Z",
  finishedAt: null,
  topFindings: [],
};

const done = {
  ...base,
  status: "done",
  progress: 100,
  score: 55,
  scoresByArea: { accessibility: 55 },
  finishedAt: "2026-10-22T10:00:40.000Z",
  topFindings: [
    {
      area: "accessibility",
      ruleId: "a11y.image-alt",
      severity: "critical",
      title: "Las imágenes deben tener texto alternativo",
      description: "Afecta a 3 elementos en 2 páginas.",
      legalBasis: "WCAG 2.1 · 1.1.1 (A) · Ley 11/2023 y UNE-EN 301 549",
    },
    {
      area: "accessibility",
      ruleId: "a11y.statement-missing",
      severity: "high",
      title: "No hay enlace a una declaración de accesibilidad",
      description: "No hemos encontrado ningún enlace.",
      legalBasis: "Ley 11/2023",
    },
  ],
};

async function mockApi(page: Page, sequence: object[]) {
  const posted: unknown[] = [];
  await page.route("**/api/scan", async (route) => {
    posted.push(route.request().postDataJSON());
    await route.fulfill({ status: 202, json: { id: SCAN_ID } });
  });
  let calls = 0;
  await page.route(`**/api/scan/${SCAN_ID}`, async (route) => {
    const body = sequence[Math.min(calls, sequence.length - 1)];
    calls += 1;
    await route.fulfill({ status: 200, json: body });
  });
  return { posted, calls: () => calls };
}

async function startScan(page: Page, url: string) {
  await page.goto("/");
  await page.getByLabel("Dirección de tu web").fill(url);
  await page.getByRole("button", { name: "Analizar mi web gratis" }).click();
  await page.waitForURL(`**/scan/${SCAN_ID}`);
}

test.describe("flujo de escaneo", () => {
  test.use({ reducedMotion: "reduce" });

  test("de la landing al resultado, con sondeo y progreso", async ({ page }) => {
    const api = await mockApi(page, [
      { ...base, status: "queued", progress: 0 },
      { ...base, status: "running", progress: 45 },
      done,
    ]);
    await startScan(page, "www.TuEmpresa.es");
    expect(api.posted[0]).toEqual({ url: "https://www.tuempresa.es/", turnstileToken: "" });

    await expect(page.getByRole("heading", { level: 1, name: "Analizando tuempresa.es" })).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Progreso del análisis" })).toBeVisible();

    await expect(page.getByRole("heading", { level: 1, name: "tuempresa.es" })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("55", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Las imágenes deben tener texto alternativo" })).toBeVisible();
    await expect(page.getByText("Revisión técnica automatizada. No constituye asesoramiento jurídico.").first()).toBeVisible();
    expect(api.calls()).toBe(3);

    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  });

  test("la página de progreso es accesible", async ({ page }) => {
    await mockApi(page, [{ ...base, status: "running", progress: 25 }]);
    await page.goto(`/scan/${SCAN_ID}`);
    const bar = page.getByRole("progressbar", { name: "Progreso del análisis" });
    await expect(bar).toHaveAttribute("aria-valuenow", "25");
    await expect(page.getByText("Analizando la accesibilidad de la portada (en curso)")).toBeAttached();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  });

  test("muestra el motivo si el análisis falla", async ({ page }) => {
    await mockApi(page, [{ ...base, status: "failed", progress: 10, error: "El archivo robots.txt de la web no permite el análisis automático de la página de inicio." }]);
    await page.goto(`/scan/${SCAN_ID}`);
    await expect(page.getByRole("heading", { name: "No hemos podido terminar el análisis" })).toBeVisible();
    await expect(page.getByText(/robots\.txt/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Analizar otra vez" })).toHaveAttribute("href", "/#analizar");
  });

  test("muestra el error de la API en el formulario", async ({ page }) => {
    await page.route("**/api/scan", (route) =>
      route.fulfill({ status: 429, json: { error: "Has hecho 5 análisis en la última hora. Espera un poco antes de lanzar otro." } }),
    );
    await page.goto("/");
    await page.getByLabel("Dirección de tu web").fill("tuempresa.es");
    await page.getByRole("button", { name: "Analizar mi web gratis" }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveText(/5 análisis en la última hora/);
    await expect(page).toHaveURL(/\/$/);
  });

  test("ids no válidos llevan a la página 404", async ({ page }) => {
    const response = await page.goto("/scan/no-es-un-uuid");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "No encontramos esta página" })).toBeVisible();
  });
});
