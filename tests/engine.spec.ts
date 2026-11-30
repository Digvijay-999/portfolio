import { expect, test } from "@playwright/test";

// Console noise from the GPU driver or library deprecations is not a page error.
const ignorable = (t: string) => /GPU stall|GL Driver Message|THREE\.Clock/.test(t);

test("home loads, the hero assembles, and scrolling never re-renders the cloud", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && !ignorable(m.text()) && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Digvijay Patil");
  await page.waitForFunction(() => window.__dots?.assembled === true, null, { timeout: 30_000 });

  const before = await page.evaluate(() => window.__dotsRenders ?? 0);
  for (let i = 1; i <= 12; i++) {
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => ({ renders: window.__dotsRenders ?? 0, frames: window.__dotsFrames ?? 0 }));
  expect(after.frames).toBeGreaterThan(30);
  // The wheel really moved the page (Lenis is driven by GSAP's ticker) and the cloud left the hero.
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  expect(await page.evaluate(() => window.__dots?.toId)).not.toBe("hero");
  expect(after.renders).toBe(before);
  expect(errors).toEqual([]);
});
