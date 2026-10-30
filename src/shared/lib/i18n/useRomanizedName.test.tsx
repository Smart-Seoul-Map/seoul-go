import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { DEFAULT_LOCALE } from "./locale";
import { localeStore } from "./localeStore";
import { useRomanizedName } from "./useRomanizedName";

afterEach(() => {
  localeStore.setState({ locale: DEFAULT_LOCALE });
});

test("한국어 화면에서는 로마자 줄을 만들지 않는다", () => {
  const { result } = renderHook(() => useRomanizedName("종로"));

  expect(result.current).toBeNull();
});

test("영어 화면에서는 로마자를 돌려주고, 언어나 이름이 바뀌면 다시 계산한다", () => {
  const { result, rerender } = renderHook(({ name }) => useRomanizedName(name), {
    initialProps: { name: "종로" },
  });
  expect(result.current).toBeNull();

  act(() => localeStore.setState({ locale: "en" }));
  expect(result.current).toBe("Jongno");

  rerender({ name: "왕십리" });
  expect(result.current).toBe("Wangsimni");

  act(() => localeStore.setState({ locale: "ko" }));
  expect(result.current).toBeNull();
});
