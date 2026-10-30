import type { MessagesOf } from "@shared/lib/i18n/localizedMessages";

export const PLACES_MESSAGES_KO = {
  detail: {
    bodyLabel: "장소 상세 정보",
    imagePending: "이미지 준비중",
    subtitle: "탐방중 이런 정보를 만나요!",
    newTab: (label: string): string => `${label} (새 탭에서 열기)`,
    newTabTitle: "새 탭에서 열기",
    naverSearch: (name: string): string => `${name} 네이버 검색`,
    naverSearchTitle: "네이버 검색",
    addToCourse: "스탬프 코스 추가",
    courseDone: "스탬프 코스 완료",
    stamp: "스탬프",
    stampAcquired: "획득 완료",
    stampPending: "아직 획득 전",
  },
} as const;

export type PlacesMessages = MessagesOf<typeof PLACES_MESSAGES_KO>;
