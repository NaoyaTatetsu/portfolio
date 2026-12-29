import { expect, type Page, test } from "@playwright/test";

// iPhone Duo の Safari 27.1 の表示サイズ（CSS px、ツールバー表示時）
const OUTER_LANDSCAPE = { width: 594, height: 368 };
const INNER_LANDSCAPE = { width: 951, height: 585 };
const INNER_PORTRAIT = { width: 669, height: 867 };

const HEADER_HEIGHT = 64;

// 軌道を動かし（バブル1つ分の間隔 ≒ 17 秒で全体を網羅）、バブル・画像・名前が通る範囲を調べる
const measureOrbit = (page: Page) =>
  page.evaluate(() => {
    const animations = document
      .getAnimations()
      .filter(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName === "orbit",
      );
    const rect = (selector: string) =>
      [...document.querySelectorAll(selector)].map((el) =>
        el.getBoundingClientRect(),
      );
    const area = { left: Infinity, top: Infinity, right: 0, bottom: 0 };
    let pageWidth = 0;
    let coversName = false;
    for (let second = 0; second < 18; second++) {
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = second * 1000;
      }
      for (const r of rect(".orbit-bubble, .orbit-avatar, main h2")) {
        area.left = Math.min(area.left, r.left);
        area.top = Math.min(area.top, r.top);
        area.right = Math.max(area.right, r.right);
        area.bottom = Math.max(area.bottom, r.bottom);
      }
      const [name] = rect("main h2");
      coversName ||= rect(".orbit-bubble").some(
        (r) =>
          r.left < name.right &&
          r.right > name.left &&
          r.top < name.bottom &&
          r.bottom > name.top,
      );
      pageWidth = Math.max(pageWidth, document.documentElement.scrollWidth);
    }
    return {
      ...area,
      pageWidth,
      coversName,
      bubbles: rect(".orbit-bubble").length,
    };
  });

// 折りたたみ端末を半分折った状態を再現する
const fold = async (
  page: Page,
  size: { width: number; height: number },
  orientation: "vertical" | "horizontal",
) => {
  const client = await page.context().newCDPSession(page);
  const length = orientation === "vertical" ? size.width : size.height;
  await client.send("Emulation.setDeviceMetricsOverride", {
    ...size,
    deviceScaleFactor: 1,
    mobile: true,
    displayFeature: {
      orientation,
      offset: Math.floor(length / 2),
      maskLength: 0,
    },
    devicePosture: { type: "folded" },
  });
};

test.describe("折りたたみ端末のトップページ", () => {
  test.use({ isMobile: true, hasTouch: true });

  for (const size of [OUTER_LANDSCAPE, INNER_LANDSCAPE]) {
    test(`横向き ${size.width}x${size.height} で1画面に収まる`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      const area = await measureOrbit(page);
      expect(area.coversName).toBe(false);
      expect(area.bubbles).toBe(7);
      expect(area.top).toBeGreaterThanOrEqual(HEADER_HEIGHT);
      expect(area.bottom).toBeLessThanOrEqual(size.height);
      expect(area.left).toBeGreaterThanOrEqual(0);
      expect(area.right).toBeLessThanOrEqual(size.width);
    });
  }

  for (const width of [382, 385, 402]) {
    test(`幅 ${width}px で横にはみ出さない`, async ({ page }) => {
      await page.setViewportSize({ width, height: 580 });
      await page.goto("/");
      expect((await measureOrbit(page)).pageWidth).toBe(width);
    });
  }

  test("縦の折り目で半分折ると左側に収まる", async ({ page }) => {
    await fold(page, INNER_LANDSCAPE, "vertical");
    await page.goto("/");
    const area = await measureOrbit(page);
    expect(area.coversName).toBe(false);
    expect(area.left).toBeGreaterThanOrEqual(0);
    expect(area.right).toBeLessThanOrEqual(
      Math.floor(INNER_LANDSCAPE.width / 2),
    );
  });

  test("横の折り目で半分折ると上側に収まる", async ({ page }) => {
    await fold(page, INNER_PORTRAIT, "horizontal");
    await page.goto("/");
    const area = await measureOrbit(page);
    expect(area.coversName).toBe(false);
    expect(area.top).toBeGreaterThanOrEqual(HEADER_HEIGHT);
    expect(area.bottom).toBeLessThanOrEqual(
      Math.floor(INNER_PORTRAIT.height / 2),
    );
  });
});
