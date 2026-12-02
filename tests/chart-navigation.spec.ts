import { expect, test, type Locator, type Page } from "@playwright/test";

const financesPath = "/posts/2018/12/31/old_years_review_finances/";
const chartSelector = "canvas[data-chart-config]";

function drawnChartCount(charts: Locator) {
  return charts.evaluateAll(
    canvases =>
      canvases.filter(canvas => {
        if (!(canvas instanceof HTMLCanvasElement)) return false;
        const { width, height } = canvas;
        if (!width || !height) return false;
        const pixels = canvas
          .getContext("2d")
          ?.getImageData(0, 0, width, height);
        return pixels?.data.some((value, i) => i % 4 === 3 && value !== 0);
      }).length
  );
}

function afterClientNavigation(page: Page) {
  return page.evaluate(
    () =>
      new Promise<void>(resolve => {
        document.addEventListener("astro:page-load", () => resolve(), {
          once: true,
        });
      })
  );
}

test("draws every chart after Astro client-side navigation", async ({
  page,
}) => {
  await page.goto(financesPath);
  const charts = page.locator(chartSelector);
  await expect(charts).toHaveCount(4);
  await expect.poll(() => drawnChartCount(charts)).toBe(4);

  await Promise.all([
    afterClientNavigation(page),
    page.getByRole("link", { name: /Year in Review: Fitness/ }).click(),
  ]);
  await expect(page).toHaveURL(/old_years_review_fitness/);
  await expect(charts).toHaveCount(9);
  try {
    await expect.poll(() => drawnChartCount(charts)).toBe(9);
  } finally {
    if (process.env.CHART_SCREENSHOT) {
      await expect(page.locator("html")).not.toHaveAttribute(
        "data-astro-transition",
        /.+/
      );
      await charts.first().scrollIntoViewIfNeeded();
      await page.screenshot({ path: process.env.CHART_SCREENSHOT });
    }
  }

  await Promise.all([afterClientNavigation(page), page.goBack()]);
  await expect(page).toHaveURL(financesPath);
  await expect(charts).toHaveCount(4);
  await expect.poll(() => drawnChartCount(charts)).toBe(4);
});
