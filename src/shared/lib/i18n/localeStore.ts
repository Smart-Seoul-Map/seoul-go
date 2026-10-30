import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import { DEFAULT_LOCALE, resolveBrowserLocale, type Locale } from "./locale";
import { readStoredLocale, writeStoredLocale, type LocaleStorage } from "./localeStorage";

type LocaleState = { locale: Locale };

// 앱 전체 화면 언어. 브라우저 판정은 initLocale(앱 시작)에서만 하므로 단위 테스트는 한국어 그대로다.
export const localeStore = createStore<LocaleState>()(() => ({ locale: DEFAULT_LOCALE }));

export function getLocale(): Locale {
  return localeStore.getState().locale;
}

export function useLocale(): Locale {
  return useStore(localeStore, (state) => state.locale);
}

export function subscribeLocale(listener: (locale: Locale) => void): () => void {
  return localeStore.subscribe((state, previous) => {
    if (state.locale !== previous.locale) listener(state.locale);
  });
}

// 첫 그리기 전에 한 번: 고른 언어 → 없으면 브라우저 언어. 판정 결과는 저장하지 않는다(기억하는 것은 고른 언어뿐).
export function initLocale({
  storage,
  language = typeof navigator === "undefined" ? undefined : navigator.language,
}: { storage?: LocaleStorage | null; language?: string } = {}): Locale {
  const locale = readStoredLocale(storage) ?? resolveBrowserLocale(language);
  applyLocale(locale);

  return locale;
}

// 전환 버튼: 고른 언어를 기억하고 <html lang>과 화면을 바꾼다. 다시 그리기만 하고 새로 만들지 않는다.
export function changeLocale(locale: Locale, storage?: LocaleStorage | null): void {
  writeStoredLocale(locale, storage);
  applyLocale(locale);
}

function applyLocale(locale: Locale): void {
  document.documentElement.lang = locale;
  localeStore.setState({ locale });
}
