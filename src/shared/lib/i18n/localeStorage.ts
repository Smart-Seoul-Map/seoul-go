import { isLocale, type Locale } from "./locale";

export const LOCALE_STORAGE_KEY = "seoul-go:locale:v1";
export type LocaleStorage = Pick<Storage, "getItem" | "setItem">;

// 사용자가 전환 버튼으로 고른 언어만 기억한다. 저장소를 못 쓰거나 값이 이상하면 고른 적이 없는 것으로 본다.
export function readStoredLocale(
  storage: LocaleStorage | null = getBrowserStorage()
): Locale | null {
  try {
    const value = storage?.getItem(LOCALE_STORAGE_KEY);

    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeStoredLocale(
  locale: Locale,
  storage: LocaleStorage | null = getBrowserStorage()
): void {
  try {
    storage?.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // 저장하지 못하면 다음 방문에 브라우저 언어로 다시 정할 뿐이다.
  }
}

function getBrowserStorage(): LocaleStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
