import { expect, type Page, test } from "@playwright/test";

// iPhone Duo の Safari 27.1 の表示サイズ（CSS px、ツールバー表示時）
const OUTER_LANDSCAPE = { width: 594, height: 368 };
const INNER_LANDSCAPE = { width: 951, height: 585 };
const INNER_PORTRAIT = { width: 669, height: 867 };

const HEADER_HEIGHT = 64;

// 名前とバブルのすき間の下限（px）。代替フォントで文字幅が広がった場合も満たすこと
const MIN_NAME_GAP = 2;

// 軌道を動かし（バブル1つ分の間隔 ≒ 17 秒で全体を網羅）、バブル・画像・名前が通る範囲を調べる
const measureOrbit = (page: Page) =>
  page.evaluate(async () => {
    // 代替フォントだと名前の幅が変わるので、Geist の読み込みを待つ
    await document.fonts.ready;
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
    // バブルと名前のすき間の最小値（重なると負になる）
    let nameGap = Infinity;
    // 名前は1文字ずつ打たれて幅が変わるので、一番長い文言に差し替えて固定する
    const heading = document.querySelector("main h2");
    if (heading) heading.textContent = "I'm System Engineer.|";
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
      // バブルは円なので、中心から名前の枠までの距離で測る
      for (const r of rect(".orbit-bubble")) {
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const dx = Math.max(name.left - x, 0, x - name.right);
        const dy = Math.max(name.top - y, 0, y - name.bottom);
        nameGap = Math.min(nameGap, Math.hypot(dx, dy) - r.width / 2);
      }
      pageWidth = Math.max(pageWidth, document.documentElement.scrollWidth);
    }
    return {
      ...area,
      pageWidth,
      nameGap,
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
      expect(area.nameGap).toBeGreaterThan(MIN_NAME_GAP);
      expect(area.bubbles).toBe(7);
      expect(area.top).toBeGreaterThanOrEqual(HEADER_HEIGHT);
      expect(area.bottom).toBeLessThanOrEqual(size.height);
      expect(area.left).toBeGreaterThanOrEqual(0);
      expect(area.right).toBeLessThanOrEqual(size.width);
    });
  }

  for (const width of [320, 360, 382, 385, 402, 768, 1024, 1440]) {
    test(`幅 ${width}px で横にはみ出さず、名前に重ならない`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width < 768 ? 580 : 900 });
      await page.goto("/");
      const area = await measureOrbit(page);
      expect(area.pageWidth).toBe(width);
      expect(area.nameGap).toBeGreaterThan(MIN_NAME_GAP);
    });
  }

  test("縦の折り目で半分折ると左側に収まる", async ({ page }) => {
    await fold(page, INNER_LANDSCAPE, "vertical");
    await page.goto("/");
    const area = await measureOrbit(page);
    expect(area.nameGap).toBeGreaterThan(MIN_NAME_GAP);
    expect(area.left).toBeGreaterThanOrEqual(0);
    expect(area.right).toBeLessThanOrEqual(
      Math.floor(INNER_LANDSCAPE.width / 2),
    );
  });

  test("横の折り目で半分折ると上側に収まる", async ({ page }) => {
    await fold(page, INNER_PORTRAIT, "horizontal");
    await page.goto("/");
    const area = await measureOrbit(page);
    expect(area.nameGap).toBeGreaterThan(MIN_NAME_GAP);
    expect(area.top).toBeGreaterThanOrEqual(HEADER_HEIGHT);
    expect(area.bottom).toBeLessThanOrEqual(
      Math.floor(INNER_PORTRAIT.height / 2),
    );
  });
});
