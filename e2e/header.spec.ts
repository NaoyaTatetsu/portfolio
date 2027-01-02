import { expect, test } from "@playwright/test";

const post = "/ja/blog/20261221/";

test.describe("ヘッダーの出し入れ", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(post);
  });

  test("下スクロールで隠れ、上スクロールで背景付きで戻る", async ({ page }) => {
    const header = page.locator("[data-header]");
    await expect(header).toBeInViewport();
    await expect(header).not.toHaveAttribute("data-scrolled");

    await page.mouse.wheel(0, 600);
    await expect(header).not.toBeInViewport();

    await page.mouse.wheel(0, -100);
    await expect(header).toBeInViewport();
    await expect(header).toHaveAttribute("data-scrolled");

    await page.mouse.wheel(0, -600);
    await expect(header).toBeInViewport();
    await expect(header).not.toHaveAttribute("data-scrolled");
  });

  test("隠れていてもキーボードでフォーカスすると出てくる", async ({ page }) => {
    const header = page.locator("[data-header]");
    await page.mouse.wheel(0, 600);
    await expect(header).not.toBeInViewport();
    await page.keyboard.press("Tab");
    await expect(header.getByRole("link", { name: "Home" })).toBeFocused();
    await expect(header).toBeInViewport();
  });

  test("言語メニューを開いている間は隠れない", async ({ page }) => {
    const header = page.locator("[data-header]");
    await header.getByRole("button", { name: "Switch language" }).click();
    await page.mouse.wheel(0, 600);
    await expect(header).toHaveAttribute("data-hidden");
    await expect(header).toBeInViewport({ ratio: 0.9 });
  });
});
