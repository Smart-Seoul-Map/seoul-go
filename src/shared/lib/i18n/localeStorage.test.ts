import { expect, test, vi } from "vitest";

import {
  LOCALE_STORAGE_KEY,
  readStoredLocale,
  writeStoredLocale,
  type LocaleStorage,
} from "./localeStorage";

function createMemoryStorage(initial: Record<string, string> = {}): LocaleStorage {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("고른 언어를 seoul-go:locale:v1 키에 기억하고 다시 읽는다", () => {
  const storage = createMemoryStorage();
  expect(LOCALE_STORAGE_KEY).toBe("seoul-go:locale:v1");
  expect(readStoredLocale(storage)).toBeNull();

  writeStoredLocale("en", storage);

  expect(storage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
  expect(readStoredLocale(storage)).toBe("en");
});

test.each(["fr", "", "KO", "en-US"])("저장된 값 '%s'는 고른 적이 없는 것으로 본다", (value) => {
  expect(readStoredLocale(createMemoryStorage({ [LOCALE_STORAGE_KEY]: value }))).toBeNull();
});

test("저장소를 못 쓰면 던지지 않고 고른 적이 없는 것으로 본다", () => {
  const storage: LocaleStorage = {
    getItem: vi.fn(() => {
      throw new Error("blocked");
    }),
    setItem: vi.fn(() => {
      throw new Error("blocked");
    }),
  };

  expect(readStoredLocale(storage)).toBeNull();
  expect(() => writeStoredLocale("en", storage)).not.toThrow();
  expect(readStoredLocale(null)).toBeNull();
  expect(() => writeStoredLocale("en", null)).not.toThrow();
});
