import { expect, test } from "./support/fixtures";

/**
 * The cursor has one hidden state: touch devices never mount it, and lime CTAs
 * (plus the next-project row) hide the bubble so it cannot cover their labels.
 */
test.describe("cursor hidden states", () => {
  test("hides over the header contact pill", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-cursor", "on");

    await page.locator(".header-cta").hover();

    await expect(page.locator("html")).toHaveAttribute(
      "data-cursor-state",
      "hidden",
    );
    await expect(page.locator(".cursor-magnetic")).toHaveCSS("opacity", "0");
  });

  test("hides over the next-project row and the contact submit", async ({
    page,
  }) => {
    await page.goto("/work/anom-creative");
    await expect(page.locator("html")).toHaveAttribute("data-cursor", "on");

    await page.locator("[data-next-project]").hover();
    await expect(page.locator("html")).toHaveAttribute(
      "data-cursor-state",
      "hidden",
    );
    await expect(page.locator(".cursor-magnetic__label")).not.toBeVisible();

    await page.goto("/contact");
    await page.locator('button[type="submit"]').hover();
    await expect(page.locator("html")).toHaveAttribute(
      "data-cursor-state",
      "hidden",
    );
  });
});