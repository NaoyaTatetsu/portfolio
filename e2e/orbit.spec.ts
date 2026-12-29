import { expect, type Page, test } from "@playwright/test";

// 軌道の自動回転を止めて、指定した秒数の位置に固定する
const freezeOrbit = (page: Page, second: number) =>
  page.evaluate((time) => {
    for (const animation of document.getAnimations()) {
      if (
        animation instanceof CSSAnimation &&
        animation.animationName === "orbit"
      ) {
        animation.pause();
        animation.currentTime = time * 1000;
      }
    }
  }, second);

const bubble = (page: Page, index: number) =>
  page
    .locator(".orbit-bubble")
    .nth(index)
    .evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        x: rect.x + rect.width / 2,
        y: rect.y + rect.height / 2,
        width: rect.width,
        zIndex: Number(getComputedStyle(el).zIndex),
      };
    });

test.describe("トップページの軌道", () => {
  test("手前では大きく画像の前、奥では小さく画像の後ろを120秒で1周する", async ({
    page,
  }) => {
    await page.goto("/");
    await freezeOrbit(page, 30);
    const front = await bubble(page, 0);
    await freezeOrbit(page, 90);
    const back = await bubble(page, 0);

    expect(front.x).toBeCloseTo(back.x, 0);
    expect(front.y).toBeGreaterThan(back.y);
    expect(front.width).toBeGreaterThan(back.width);
    expect(front.zIndex).toBeGreaterThan(0);
    expect(back.zIndex).toBeLessThan(0);
  });

  for (const [position, second] of [
    ["手前", 30],
    ["奥", 90],
  ] as const) {
    test(`${position}のアイコンをドラッグすると同じ向きに回り、リンクは開かない`, async ({
      page,
    }) => {
      await page.goto("/");
      await freezeOrbit(page, second);
      const before = await bubble(page, 0);
      // 奥のアイコンは下半分が画像に隠れているので、上端に近い所をつかむ
      const y = before.y - before.width / 4;
      await page.mouse.move(before.x, y);
      await page.mouse.down();
      await page.mouse.move(before.x + 106, y, { steps: 10 });
      // 止めてから離し、惰性で回らないようにする
      await page.waitForTimeout(150);
      await page.mouse.up();

      const after = await bubble(page, 0);
      expect(after.x - before.x).toBeGreaterThan(70);
      expect(after.x - before.x).toBeLessThan(115);
      await expect(page).toHaveURL("/");
    });
  }

  test("手を離すと自動回転が再開する", async ({ page }) => {
    await page.goto("/");
    const playState = () =>
      page
        .locator(".orbit")
        .evaluate((el) => getComputedStyle(el).animationPlayState);
    const avatar = await page.getByAltText("立津尚也").boundingBox();
    if (!avatar) throw new Error("画像が見つからない");
    await page.mouse.move(avatar.x + 80, avatar.y + 80);
    await page.mouse.down();
    await page.mouse.move(avatar.x + 160, avatar.y + 80, { steps: 5 });
    expect(await playState()).toBe("paused");
    await page.mouse.up();
    expect(await playState()).toBe("running");
  });

  test("動きを減らす設定では自動で回らず、ドラッグでだけ回る", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const before = await bubble(page, 1);
    await page.waitForTimeout(300);
    expect((await bubble(page, 1)).x).toBe(before.x);

    await page.mouse.move(before.x, before.y);
    await page.mouse.down();
    await page.mouse.move(before.x - 80, before.y, { steps: 5 });
    await page.mouse.up();
    expect((await bubble(page, 1)).x).toBeLessThan(before.x - 40);
  });

  test("ドラッグせずにクリックするとリンクが開く", async ({ page }) => {
    await page.goto("/");
    await freezeOrbit(page, 30);
    const { x, y } = await bubble(page, 0);
    await page.mouse.click(x, y);
    await expect(page).toHaveURL(/\/ja\/profile\/?$/);
  });

  test.describe("スマホ", () => {
    test.use({
      viewport: { width: 390, height: 420 },
      isMobile: true,
      hasTouch: true,
    });

    const swipe = async (page: Page, dx: number, dy: number) => {
      const client = await page.context().newCDPSession(page);
      const { x, y } = await bubble(page, 0);
      const send = (type: string, step: number) =>
        client.send("Input.dispatchTouchEvent", {
          type: type as "touchMove",
          touchPoints:
            type === "touchEnd"
              ? []
              : [{ x: x + (dx * step) / 10, y: y + (dy * step) / 10 }],
        });
      await send("touchStart", 0);
      for (let step = 1; step <= 10; step++) await send("touchMove", step);
      await send("touchEnd", 10);
    };
    const offset = (page: Page) =>
      page
        .locator(".orbit")
        .evaluate((el) =>
          Number.parseFloat(
            getComputedStyle(el).getPropertyValue("--orbit-offset"),
          ),
        );

    test("横スワイプで回り、縦スワイプではページがスクロールする", async ({
      page,
    }) => {
      await page.goto("/");
      await freezeOrbit(page, 30);
      await swipe(page, 0, -100);
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(20);
      expect(await offset(page)).toBe(0);

      await swipe(page, 100, 0);
      expect(await offset(page)).toBeLessThan(-20);
    });
  });
});
