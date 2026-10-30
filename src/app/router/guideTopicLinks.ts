import { APP_MESSAGES } from "@app/i18n/appMessages";
import { DEFAULT_LOCALE, type Locale } from "@shared/lib/i18n/locale";
import { GUIDE_TOPIC_IDS, type GuideTopicId } from "@features/guide";
import { SEOUL_EDITION25_THEME_ID } from "@features/places";

// 서울에디션25 배지·연도 배지의 "?"는 개념 주제로 열고, 연계 테마의 "?"는 theme.<테마 ID> 주제로 연다.
export const SEOUL_EDITION25_GUIDE_TOPIC_ID = "concept.seoulEdition25" satisfies GuideTopicId;

// 주제가 없는 테마는 null이다. 그 배지에는 "?"를 그리지 않는다.
export function findThemeGuideTopicId(themeId: string): GuideTopicId | null {
  if (themeId === SEOUL_EDITION25_THEME_ID) return SEOUL_EDITION25_GUIDE_TOPIC_ID;
  const topicId = `theme.${themeId}`;

  return GUIDE_TOPIC_IDS.find((id) => id === topicId) ?? null;
}

export function getThemeHelpLabel(themeName: string, locale: Locale = DEFAULT_LOCALE): string {
  return APP_MESSAGES[locale].themeHelp(themeName);
}
