import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DEFAULT_LOCALE } from "./locale";
import { LOCALE_STORAGE_KEY, type LocaleStorage } from "./localeStorage";
import {
  changeLocale,
  getLocale,
  initLocale,
  localeStore,
  subscribeLocale,
  useLocale,
} from "./localeStore";

function createMemoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  const storage = {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      values.set(key, value);
    }),
  } satisfies LocaleStorage;

  return storage;
}

afterEach(() => {
  localeStore.setState({ locale: DEFAULT_LOCALE });
  document.documentElement.removeAttribute("lang");
});

describe("localeStore", () => {
  test("앱 시작 전(단위 테스트)에는 브라우저 언어와 관계없이 한국어다", () => {
    expect(getLocale()).toBe("ko");
  });

  test("고른 언어가 있으면 브라우저 언어보다 먼저 쓴다", () => {
    const storage = createMemoryStorage({ [LOCALE_STORAGE_KEY]: "en" });

    expect(initLocale({ storage, language: "ko-KR" })).toBe("en");
    expect(getLocale()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });

  test("고른 언어가 없으면 브라우저 언어로 정한다", () => {
    expect(initLocale({ storage: createMemoryStorage(), language: "en-US" })).toBe("en");
    expect(document.documentElement.lang).toBe("en");

    expect(initLocale({ storage: createMemoryStorage(), language: "ko-KR" })).toBe("ko");
    expect(getLocale()).toBe("ko");
    expect(document.documentElement.lang).toBe("ko");
  });

  test("첫 방문 판정 결과는 저장하지 않는다", () => {
    const storage = createMemoryStorage();

    initLocale({ storage, language: "en-US" });

    expect(storage.setItem).not.toHaveBeenCalled();
  });

  test("전환하면 고른 언어를 저장하고 <html lang>을 바꾸고 구독자에게 한 번 알린다", () => {
    const storage = createMemoryStorage();
    const listener = vi.fn();
    const unsubscribe = subscribeLocale(listener);

    changeLocale("en", storage);

    expect(storage.setItem).toHaveBeenCalledExactlyOnceWith(LOCALE_STORAGE_KEY, "en");
    expect(document.documentElement.lang).toBe("en");
    expect(getLocale()).toBe("en");
    expect(listener).toHaveBeenCalledExactlyOnceWith("en");
    unsubscribe();
  });

  test("같은 언어로 다시 정하면 구독자를 부르지 않고, 구독을 끊으면 더 알리지 않는다", () => {
    const storage = createMemoryStorage();
    const listener = vi.fn();
    const unsubscribe = subscribeLocale(listener);

    changeLocale("en", storage);
    changeLocale("en", storage);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    changeLocale("ko", storage);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getLocale()).toBe("ko");
  });

  test("useLocale은 언어가 바뀌면 바뀐 값으로 다시 그린다", () => {
    const { result } = renderHook(() => useLocale());
    expect(result.current).toBe("ko");

    act(() => changeLocale("en", createMemoryStorage()));

    expect(result.current).toBe("en");
  });
});
