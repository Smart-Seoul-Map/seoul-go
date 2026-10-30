import type { AppMessages } from "./appMessages.ko";

// 검수 전 초안. 키·함수 인자는 ko와 같아야 한다(satisfies가 확인).
export const APP_MESSAGES_EN = {
  documentTitle: "Seoul GO - Discover hidden spots in Seoul",
  entryPlaceClose: "Close place info",
  placeImageAlt: (name: string): string => `Photo of ${name}`,
  selectionYearHelp: "About Seoul Edition years",
  themeHelp: (themeName: string): string => `About ${themeName}`,
} as const satisfies AppMessages;
