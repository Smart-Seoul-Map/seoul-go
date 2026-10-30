import { defineConfig, devices } from "@playwright/test";

const previewPort = 4173;
const previewHost = "127.0.0.1";
const previewUrl = process.env.PLAYWRIGHT_BASE_URL ?? `http://${previewHost}:${previewPort}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  timeout: 60_000,
  workers: 1,
  reporter: [[process.env.CI ? "github" : "list"], ["html", { open: "never" }]],
  use: {
    baseURL: previewUrl,
    // 앱은 브라우저 언어로 화면 언어를 정한다(Playwright 기본 en-US). 기존 e2e는 한국어 화면 기준이다.
    locale: "ko-KR",
    // 첫 진입 번호 안내가 장면 클릭을 막지 않도록 이미 본 상태로 시작한다. 안내 자체는 단위 테스트에서 확인한다.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(previewUrl).origin,
          localStorage: [{ name: "seoul-go:entry-guide-seen:v1", value: "1" }],
        },
      ],
    },
    channel: "chromium",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: process.env.PLAYWRIGHT_VIDEO === "1" ? "retain-on-failure" : "off",
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: `node ./node_modules/vite/bin/vite.js preview --host ${previewHost} --port ${previewPort}`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        url: previewUrl,
      },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: {
          args: ["--disable-gpu", "--disable-dev-shm-usage"],
        },
      },
    },
  ],
});
