import { expect, test } from "./support/fixtures";

/**
 * The cursor has one hidden state: touch devices never mount it, and the lime
 * form submit and the next-project row hide the bubble so it cannot cover
 * their labels. The header pill and the round CTA use the link state.
 */
test.describe("cursor hidden states", () => {
  test("hides over the next-project row and the contact submit", async ({
    page,
  }) => {
    await page.goto("/work/anom-creative");
    await expect(page.locator("html")).toHaveAttribute("data-cursor", "on");

    await page.locator("[data-next-project]").hover();
    await expect(page.locator("html")).toHaveAttribute(
      "data-cursor-state",
      "hide",
    );
    await expect(page.locator(".cursor__label")).not.toBeVisible();

    await page.goto("/contact");
    await page.locator('button[type="submit"]').hover();
    await expect(page.locator("html")).toHaveAttribute(
      "data-cursor-state",
      "hide",
    );
  });
});