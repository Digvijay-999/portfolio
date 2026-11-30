import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { projects } from "../content/projects";

// GPU driver chatter, a library deprecation, and the third-party contribution API are not page errors.
const ignorable = (t: string) => /GPU stall|GL Driver Message|THREE\.Clock|github-contributions-api/.test(t);

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !ignorable(m.text() + " " + (m.location().url ?? ""))) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Scroll so a chapter sits at a fraction of its beats (0 = just settled, 1 = last beat). */
async function scrollChapter(page: Page, id: string, f: number) {
  await page.evaluate(
    ([id, f]) => {
      const el = document.getElementById(id as string)!;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const start = top + 0.6 * innerHeight;
      const end = top + el.offsetHeight - innerHeight;
      window.scrollTo(0, start + (end - start) * (f as number));
    },
    [id, f] as const,
  );
  await page.waitForTimeout(700);
}

test.describe("home", () => {
  test("loads with no console errors and every chapter is reachable", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.waitForFunction(() => window.__dots?.assembled === true, null, { timeout: 30_000 });
    for (const p of projects) {
      await expect(page.locator(`#${p.slug}`)).toHaveCount(1);
      await scrollChapter(page, p.slug, 0);
      const shown = await page.evaluate(() => [window.__dots!.fromId, window.__dots!.toId]);
      expect(shown, p.slug).toContain(p.shapes[0]);
      await expect(page.locator(`#${p.slug}-title`)).toHaveText(p.name);
    }
    for (const id of ["about", "contact", "goodbye"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  for (const vp of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`screenshot suite ${vp.width}x${vp.height}`, async ({ page }) => {
      test.setTimeout(600_000);
      await page.setViewportSize(vp);
      await page.goto("/");
      await page.waitForFunction(() => window.__dots?.assembled === true, null, { timeout: 30_000 });
      await page.screenshot({ path: `tests/__screens__/${vp.width}-hero.png` });
      for (const p of projects) {
        for (const f of [0, 0.5, 1]) {
          await scrollChapter(page, p.slug, f);
          await page.screenshot({ path: `tests/__screens__/${vp.width}-${p.slug}-${f * 100}.png` });
        }
      }
      for (const id of ["about", "experience-title", "skills-title", "contact", "goodbye"]) {
        await page.locator(`#${id}`).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 40));
        await page.waitForTimeout(900);
        await page.screenshot({ path: `tests/__screens__/${vp.width}-${id}.png` });
      }
      for (const p of projects) {
        await page.goto(`/work/${p.slug}`);
        await page.waitForFunction(() => window.__dots?.assembled === true, null, { timeout: 30_000 });
        await page.screenshot({ path: `tests/__screens__/${vp.width}-work-${p.slug}.png` });
      }
    });
  }
});

test.describe("case studies", () => {
  for (const p of projects) {
    test(`/work/${p.slug} renders`, async ({ page }) => {
      const errors = watchErrors(page);
      const res = await page.goto(`/work/${p.slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.name);
      for (const h of ["The problem", "What I built", "Architecture", "Three decisions", "Proof", "Limits and next steps"]) {
        await expect(page.getByRole("heading", { level: 2, name: h })).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
  }
});

test.describe("accessibility", () => {
  for (const path of ["/", "/work/tasklane"]) {
    test(`axe: no serious or critical violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForTimeout(1500);
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
    });
  }

  test("keyboard reaches the dock, the palette and a case-study button", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Work" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#work-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    const cta = page.locator("#tasklane").getByRole("link", { name: "Open the case study" });
    await cta.focus();
    await expect(cta).toBeFocused();
  });
});

test("reduced motion: no assembly, all content readable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForFunction(() => window.__dots?.assembled === true, null, { timeout: 15_000 });
  const asm = await page.evaluate(() => window.__dots!.assemble);
  expect(asm).toBe(1);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await scrollChapter(page, "tasklane", 0);
  await expect(page.locator("#tasklane [data-chapter-header]")).toHaveCSS("opacity", "1");
});

test("no WebGL2: no canvas, the shape images show instead", async ({ page }) => {
  await page.addInitScript(() => {
    // Test shim: report no WebGL2, pass every other context type through.
    const proto = HTMLCanvasElement.prototype as unknown as { getContext: (...a: unknown[]) => unknown };
    const orig = proto.getContext;
    proto.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
      return args[0] === "webgl2" ? null : orig.apply(this, args);
    };
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/no-webgl/);
  await expect(page.locator("canvas")).toHaveCount(0);
  const hero = page.locator("#top img.shape-fallback");
  await expect(hero).toBeVisible();
  await expect.poll(() => hero.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Digvijay Patil");
});
