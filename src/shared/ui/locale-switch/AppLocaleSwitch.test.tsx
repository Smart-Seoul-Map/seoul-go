import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { LOCALE_STORAGE_KEY } from "@shared/lib/i18n/localeStorage";
import { getLocale, localeStore } from "@shared/lib/i18n/localeStore";

import { SHARED_UI_MESSAGES_EN } from "../messages/sharedUiMessages.en";
import { SHARED_UI_MESSAGES_KO } from "../messages/sharedUiMessages.ko";
import { AppLocaleSwitch } from "./AppLocaleSwitch";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localeStore.setState({ locale: DEFAULT_LOCALE });
  document.documentElement.removeAttribute("lang");
  localStorage.clear();
});

describe("AppLocaleSwitch", () => {
  test("'언어' 묶음 안에 한국어·English 두 칸을 두고 지금 언어 칸만 눌린 상태로 보여 준다", () => {
    render(<AppLocaleSwitch />);
    const group = screen.getByRole("group", { name: SHARED_UI_MESSAGES_KO.localeSwitch.label });
    const korean = within(group).getByRole("button", { name: "한국어" });
    const english = within(group).getByRole("button", { name: "English" });

    expect(korean).toHaveTextContent("한");
    expect(english).toHaveTextContent("EN");
    expect(korean).toHaveAttribute("lang", "ko");
    expect(english).toHaveAttribute("lang", "en");
    expect(korean).toHaveAttribute("aria-pressed", "true");
    expect(english).toHaveAttribute("aria-pressed", "false");
  });

  test("English를 누르면 화면 언어·<html lang>을 바꾸고 고른 언어를 기억한다", () => {
    render(<AppLocaleSwitch />);

    fireEvent.click(screen.getByRole("button", { name: "English" }));

    expect(getLocale()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
    const group = screen.getByRole("group", { name: SHARED_UI_MESSAGES_EN.localeSwitch.label });
    expect(within(group).getByRole("button", { name: "English" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(within(group).getByRole("button", { name: "한국어" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  test("이미 고른 칸을 누르면 저장도 언어 변경도 하지 않는다", () => {
    render(<AppLocaleSwitch />);

    fireEvent.click(screen.getByRole("button", { name: "한국어" }));

    expect(getLocale()).toBe("ko");
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.hasAttribute("lang")).toBe(false);
  });
});
