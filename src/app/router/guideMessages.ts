import type { Locale } from "@shared/lib/i18n/locale";
import type { LocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { ENTRY_ASSET_PLACES_BY_LOCALE } from "@features/entry-exploration";
import {
  createGuideMessagesEn,
  createGuideMessagesKo,
  type GuideExternalMessageKey,
  type GuideMessages,
} from "@features/guide";

// 테마·에셋 설명은 인트로 설정 문구를 그대로 쓴다(REQ-F-008 요구 8, 두 벌 금지). 언어마다 같은 언어의 설명을 넣는다.
function createGuideExternalMessages(
  locale: Locale
): Readonly<Record<GuideExternalMessageKey, string>> {
  const places = ENTRY_ASSET_PLACES_BY_LOCALE[locale];

  return {
    "theme.1777251935025.answer": places.waterfront.description,
    "asset.hanok.answer": places.hanok.description,
    "asset.store.answer": places.store.description,
  };
}

export const GUIDE_MESSAGES: LocalizedMessages<GuideMessages> = {
  ko: createGuideMessagesKo(createGuideExternalMessages("ko")),
  en: createGuideMessagesEn(createGuideExternalMessages("en")),
};

// 예전 이름(테스트가 쓴다). GUIDE_MESSAGES.ko와 같은 객체다.
export const GUIDE_MESSAGES_KO = GUIDE_MESSAGES.ko;
