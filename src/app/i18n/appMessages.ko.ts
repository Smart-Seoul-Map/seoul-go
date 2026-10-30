import type { MessagesOf } from "@shared/lib/i18n/localizedMessages";

export const APP_MESSAGES_KO = {
  documentTitle: "서울고 - 서울 숨은 명소 탐색",
  entryPlaceClose: "장소 정보 닫기",
  placeImageAlt: (name: string): string => `${name} 대표 이미지`,
  selectionYearHelp: "서울에디션 연도 도움말",
  themeHelp: (themeName: string): string => `${themeName} 도움말`,
} as const;

export type AppMessages = MessagesOf<typeof APP_MESSAGES_KO>;
