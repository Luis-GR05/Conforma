import { expect, test } from "@playwright/test";

// Móviles pequeños y grandes, tablets en vertical y horizontal, portátiles y escritorio.
const VIEWPORTS = [
  { name: "móvil 320", width: 320, height: 568 },
  { name: "móvil 360", width: 360, height: 740 },
  { name: "móvil 390", width: 390, height: 844 },
  { name: "móvil 430", width: 430, height: 932 },
  { name: "tablet 768", width: 768, height: 1024 },
  { name: "tablet 820", width: 820, height: 1180 },
  { name: "tablet horizontal 1024", width: 1024, height: 768 },
  { name: "tablet 1024 vertical", width: 1024, height: 1366 },
  { name: "portátil 1280", width: 1280, height: 800 },
  { name: "escritorio 1440", width: 1440, height: 900 },
  { name: "escritorio 1920", width: 1920, height: 1080 },
] as const;

const PAGES = ["/", "/demo", "/descargar", "/entrar", "/aviso-legal", "/privacidad", "/cookies", "/accesibilidad"];

test.describe("responsive", () => {
  test.skip(({ isMobile }) => isMobile, "Los anchos se fijan explícitamente; basta con un proyecto.");
  test.use({ reducedMotion: "reduce" });

  for (const viewport of VIEWPORTS) {
    test(`${viewport.name}: sin scroll horizontal ni elementos desbordados`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      for (const path of PAGES) {
        await page.goto(path);
        const overflow = await page.evaluate(() => {
          const limit = document.documentElement.clientWidth;
          // El contenido de una región con scroll o recorte propio (p. ej. un bloque de código) no desborda la página.
          const insideClippingRegion = (el: HTMLElement) => {
            for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
              if (["auto", "scroll", "hidden", "clip"].includes(getComputedStyle(node).overflowX)) {
                const box = node.getBoundingClientRect();
                if (box.right <= limit + 1 && box.left >= -1) return true;
              }
            }
            return false;
          };
          const offenders = [...document.querySelectorAll<HTMLElement>("body *")]
            .filter((el) => {
              const rect = el.getBoundingClientRect();
              if (rect.width === 0 || rect.height === 0) return false;
              if (el.closest("[aria-hidden='true'], .sr-only, [hidden]")) return false;
              if (rect.right <= limit + 1 && rect.left >= -1) return false;
              return !insideClippingRegion(el);
            })
            .slice(0, 5)
            .map((el) => `${el.tagName.toLowerCase()}.${el.className.toString().split(" ").slice(0, 3).join(".")}`);
          return { scrollWidth: document.documentElement.scrollWidth, limit, offenders };
        });
        expect(overflow.offenders, `${path} @ ${viewport.width}px`).toEqual([]);
        expect(overflow.scrollWidth, `${path} @ ${viewport.width}px`).toBeLessThanOrEqual(overflow.limit);
      }
    });

    test(`${viewport.name}: el formulario del hero es visible y usable`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/");
      const input = page.getByLabel("Dirección de tu web");
      const button = page.getByRole("button", { name: "Analizar mi web gratis" });
      await expect(input).toBeVisible();
      await expect(button).toBeVisible();

      const inputBox = await input.boundingBox();
      const buttonBox = await button.boundingBox();
      expect(inputBox?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(buttonBox?.height ?? 0).toBeGreaterThanOrEqual(44);
      // Una sola línea en el botón: no puede envolver el texto.
      expect(buttonBox?.height ?? 0).toBeLessThan(64);
    });
  }

  test("menú móvil: se abre, navega y se cierra con Escape", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Menú" });
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("navigation", { name: "Principal (móvil)" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeFocused();
  });
});
