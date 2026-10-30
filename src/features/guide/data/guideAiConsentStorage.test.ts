import { afterEach, expect, test, vi } from "vitest";

import {
  GUIDE_AI_CONSENT_STORAGE_KEY,
  readGuideAiConsent,
  writeGuideAiConsent,
} from "./guideAiConsentStorage";

type ConsentStorage = Pick<Storage, "getItem" | "setItem">;

function createMemoryStorage(): ConsentStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

afterEach(() => {
  localStorage.clear();
});

test("저장 키는 seoul-go:guide-ai-consent:v1이다", () => {
  expect(GUIDE_AI_CONSENT_STORAGE_KEY).toBe("seoul-go:guide-ai-consent:v1");
});

test("기록이 없으면 unset이다", () => {
  expect(readGuideAiConsent(createMemoryStorage())).toBe("unset");
  expect(readGuideAiConsent(null)).toBe("unset");
});

test.each(["granted", "declined"] as const)("%s를 쓰고 다시 읽는다", (consent) => {
  const storage = createMemoryStorage();

  writeGuideAiConsent(consent, storage);

  expect(storage.getItem(GUIDE_AI_CONSENT_STORAGE_KEY)).toBe(consent);
  expect(readGuideAiConsent(storage)).toBe(consent);
});

test("모르는 값은 unset으로 읽는다", () => {
  const storage = createMemoryStorage();
  storage.setItem(GUIDE_AI_CONSENT_STORAGE_KEY, "yes");

  expect(readGuideAiConsent(storage)).toBe("unset");
});

test("저장소가 막혀 있어도 예외 없이 unset으로 본다", () => {
  const storage: ConsentStorage = {
    getItem: vi.fn(() => {
      throw new Error("blocked");
    }),
    setItem: vi.fn(() => {
      throw new Error("blocked");
    }),
  };

  expect(readGuideAiConsent(storage)).toBe("unset");
  expect(() => writeGuideAiConsent("granted", storage)).not.toThrow();
  expect(() => writeGuideAiConsent("granted", null)).not.toThrow();
});

test("저장소를 넘기지 않으면 브라우저 localStorage에 남긴다", () => {
  writeGuideAiConsent("declined");

  expect(localStorage.getItem(GUIDE_AI_CONSENT_STORAGE_KEY)).toBe("declined");
  expect(readGuideAiConsent()).toBe("declined");
});
