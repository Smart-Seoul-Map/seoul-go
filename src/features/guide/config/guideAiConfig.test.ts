import { afterEach, describe, expect, test, vi } from "vitest";

import { isGuideAiEnabled } from "./guideAiConfig";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isGuideAiEnabled", () => {
  // [VITE_GUIDE_AI_ENABLED, CF_PAGES_BRANCH, 기대값]. undefined는 변수가 없는 빌드(로컬·CI)다.
  test.each([
    ["", "dev", true],
    ["", "main", false],
    ["", undefined, false],
    ["", "feature/197-guide-help-ai-i18n", false],
    ["true", "main", true],
    ["false", "dev", false],
    // 모르는 값은 덮어쓰기로 보지 않고 브랜치 기준으로 돌아간다.
    ["yes", "dev", true],
  ])("VITE_GUIDE_AI_ENABLED=%j, CF_PAGES_BRANCH=%j → %s", (override, branch, expected) => {
    vi.stubEnv("VITE_GUIDE_AI_ENABLED", override);
    vi.stubEnv("CF_PAGES_BRANCH", branch);

    expect(isGuideAiEnabled()).toBe(expected);
  });
});
