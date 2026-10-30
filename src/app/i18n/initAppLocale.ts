import { setAnalyticsLocale } from "@shared/lib/analytics/analytics";
import type { Locale } from "@shared/lib/i18n/locale";
import { initLocale, subscribeLocale } from "@shared/lib/i18n/localeStore";

import { APP_MESSAGES } from "./appMessages";

let isInitialized = false;

// 첫 그리기 전에 한 번 화면 언어를 정한다. 언어가 바뀔 때마다 문서 제목과 분석 공통 속성을 맞춘다.
export function initAppLocale(): void {
  if (isInitialized) return;
  isInitialized = true;
  applyAppLocale(initLocale());
  subscribeLocale(applyAppLocale);
}

function applyAppLocale(locale: Locale): void {
  document.title = APP_MESSAGES[locale].documentTitle;
  setAnalyticsLocale(locale);
}
