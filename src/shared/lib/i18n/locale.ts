export const SUPPORTED_LOCALES = ["ko", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

// index.html의 lang="ko"와 같다. 앱 시작 판정 전과 단위 테스트의 기본값이다.
export const DEFAULT_LOCALE: Locale = "ko";

// 언어 이름은 그 언어로 적는다(전환 버튼 표시·접근 이름).
export const LOCALE_LABELS = {
  ko: { short: "한", name: "한국어" },
  en: { short: "EN", name: "English" },
} as const satisfies Record<Locale, { short: string; name: string }>;

export function isLocale(value: unknown): value is Locale {
  return SUPPORTED_LOCALES.some((locale) => locale === value);
}

// 브라우저 언어가 ko로 시작하면 한국어, 그 밖(값 없음 포함)은 영어로 보여 준다.
export function resolveBrowserLocale(language: string | undefined): Locale {
  return language?.toLowerCase().startsWith("ko") ? "ko" : "en";
}
