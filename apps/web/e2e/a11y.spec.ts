import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/aviso-legal", "/privacidad", "/cookies", "/accesibilidad", "/no-existe"];
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`axe-core (${colorScheme})`, () => {
    test.use({ colorScheme, reducedMotion: "reduce" });

    for (const path of PAGES) {
      test(`${path} sin violaciones serias ni críticas`, async ({ page }) => {
        await page.goto(path);
        await page.locator("details").evaluateAll((nodes) => nodes.forEach((node) => node.setAttribute("open", "")));
        const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(
          blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
        ).toEqual([]);
      });
    }
  });
}

test("estructura básica: lang, landmarks y enlace de salto", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
});

test("el formulario valida la URL y anuncia el error", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Analizar mi web gratis" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText("Introduce la dirección de tu web.");
  await expect(page.getByLabel("Dirección de tu web")).toBeFocused();
  await expect(page.getByLabel("Dirección de tu web")).toHaveAttribute("aria-invalid", "true");
});

test("el cambio de tema persiste sin cookies", async ({ page, context }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Modo oscuro" });
  const before = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await toggle.click();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(before);
  await page.reload();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(before);
  expect(await context.cookies()).toEqual([]);
});

test.describe("demo del escáner", () => {
  test.use({ reducedMotion: "reduce" });

  test("escanea, muestra los fallos y pasa axe con los resultados visibles", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Escanear esta web" }).click();
    await expect(page.getByText("5 fallos, 2 críticos")).toBeVisible();

    const marker = page.getByRole("button", { name: /Fallo 3:/ });
    await marker.click();
    await expect(marker).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: "La imagen principal no tiene texto alternativo" })).toBeVisible();

    await page.getByRole("button", { name: "Corregido" }).click();
    await expect(page.getByLabel("Código corregido")).toContainText('alt="Mesa con tostadas');

    const results = await new AxeBuilder({ page }).include("#demo").withTags(WCAG_TAGS).analyze();
    const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});
