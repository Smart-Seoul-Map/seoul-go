import { describe, expect, test } from "vitest";

import { DEFAULT_LOCALE, isLocale, resolveBrowserLocale } from "./locale";

describe("resolveBrowserLocale", () => {
  test.each(["ko", "ko-KR", "KO", "ko-kr"])(
    "브라우저 언어 '%s'는 한국어로 시작한다",
    (language) => {
      expect(resolveBrowserLocale(language)).toBe("ko");
    }
  );

  test.each(["en-US", "en", "ja", "zh-CN", "", undefined])(
    "브라우저 언어 '%s'는 영어로 시작한다",
    (language) => {
      expect(resolveBrowserLocale(language)).toBe("en");
    }
  );
});

describe("isLocale", () => {
  test("지원하는 언어 ko·en만 받는다", () => {
    expect(isLocale("ko")).toBe(true);
    expect(isLocale("en")).toBe(true);
    for (const value of ["fr", "", "KO", "ko-KR", null, undefined, 1]) {
      expect(isLocale(value), String(value)).toBe(false);
    }
  });

  test("기본 언어는 index.html의 lang과 같은 한국어다", () => {
    expect(DEFAULT_LOCALE).toBe("ko");
  });
});
