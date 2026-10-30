import { expect, test } from "@playwright/test";

import { GUIDE_HELP_MESSAGES_KO } from "../../src/features/guide/config/guideHelpMessages.ko";
import { GUIDE_OWN_MESSAGES_KO } from "../../src/features/guide/config/guideMessages.ko";
import { mockIntroEdition, startIntro } from "./helpers/introEdition";

// 인트로(three.js)가 WebGL을 쓰므로 소프트웨어 렌더링을 허용한다.
test.use({
  actionTimeout: 10_000,
  viewport: { width: 1366, height: 900 },
  launchOptions: {
    args: ["--disable-gpu", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"],
  },
});

type GuideAiCallLog = { __guideAiCalls: string[] };

// REQ-F-010: AI 주제 찾기는 켜진 빌드(dev 또는 VITE_GUIDE_AI_ENABLED=true)의 데스크톱 크롬(UA-CH brands에
// "Google Chrome")에서만 쓴다. Playwright Chromium은 brands에 "Google Chrome"이 없고, CI 빌드는 기능도 꺼져 있다.
// 같은 이름의 LanguageModel을 심어 두어도 부르지 않고 검색어 찾기로 답해야 한다.
test("Prompt API를 쓰지 않는 브라우저에서 도움말은 검색어 찾기로 답한다", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    const calls: string[] = [];
    Object.assign(window, {
      __guideAiCalls: calls,
      LanguageModel: {
        availability: async () => {
          calls.push("availability");
          return "available";
        },
        create: async () => {
          calls.push("create");
          throw new Error("LanguageModel.create must not be called");
        },
      },
    });
  });
  await mockIntroEdition(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await startIntro(page);
  const scene = page.getByLabel("서울 탐방 공간", { exact: true });
  await expect(scene).toBeVisible({ timeout: 20_000 });
  // 인트로 이동이 끝나기 전에는 장면이 입력을 막는다.
  await expect(scene).not.toHaveAttribute("aria-busy", "true", { timeout: 45_000 });

  const input = page.getByRole("textbox", { name: GUIDE_HELP_MESSAGES_KO.inputLabel, exact: true });
  await input.fill("다트가 안 돼");
  await input.press("Enter");

  const panel = page.getByRole("dialog", { name: GUIDE_HELP_MESSAGES_KO.panelTitle, exact: true });
  await expect(
    panel.getByRole("heading", {
      level: 3,
      name: GUIDE_OWN_MESSAGES_KO["usage.dartBlocked.question"],
      exact: true,
    })
  ).toBeVisible();
  await expect(panel.getByText(GUIDE_HELP_MESSAGES_KO.ai.foundByAi, { exact: true })).toHaveCount(
    0
  );
  await expect(
    panel.getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.ai.accept, exact: true })
  ).toHaveCount(0);
  await expect(
    panel.getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.ai.turnOn, exact: true })
  ).toHaveCount(0);
  await expect(panel.getByRole("progressbar")).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as GuideAiCallLog).__guideAiCalls)).toEqual(
    []
  );
});
