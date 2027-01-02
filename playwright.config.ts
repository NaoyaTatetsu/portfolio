import { defineConfig, devices } from "@playwright/test";

// 本番と同じ静的出力(dist/)を astro preview で配信してテストする。
// ポートは開発サーバー(4321)と衝突しないよう 4322 を使う
const PORT = 4322;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm build && pnpm preview --port ${PORT}`,
    url: `http://localhost:${PORT}/en/`,
    // Claude Code などから実行すると astro preview が自動でバックグラウンドに回り、
    // Playwright が「サーバーが終了した」と判断して失敗するため、前面で動かす
    env: { ASTRO_PREVIEW_BACKGROUND: "0" },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
