import type { MessagesOf } from "@shared/lib/i18n/localizedMessages";

export const EXPLORATION_MESSAGES_KO = {
  callout: {
    initial: {
      message: "서울 시민이 뽑은 장소가 표시됩니다.",
      description: "가까운 장소부터 자유롭게 탐방해 보세요.",
    },
    linked: {
      message: "근처에 함께 가볼 만한 장소를 찾았어요.",
      reference: (placeName: string): string => `${placeName} 기준 · 반경 1km`,
    },
    expand: "안내 펼치기",
    collapse: "안내 접기",
  },
  page: {
    mainLabel: "서울 지도 탐색",
    mapStageLabel: "서울 지도",
    nearbyButton: "근처 추천",
    themeCountListLabel: "테마별 장소 개수",
  },
  map: {
    label: "서울 지도",
    markerLoadError: "장소 마커를 불러오지 못했어요.",
    joystick: "캐릭터 이동",
  },
  districtBadge: (districtName: string): string => `현재 ${districtName} 탐방중`,
  themeBadge: (name: string, visitedCount: number, totalCount: number): string =>
    `${name} 장소 ${visitedCount}/${totalCount}`,
  imageYearMarker: (name: string, selectionYear?: number): string =>
    `${name}${selectionYear === undefined ? "" : ` ${selectionYear}년 선정`} 장소로 이동`,
  offscreen: (name: string): string => `${name} 방향`,
  placeCard: {
    imageAlt: (name: string): string => `${name} 대표 이미지`,
    addToCourse: "스탬프 코스 추가",
  },
  courseToast: {
    added: "스탬프 코스에 담았어요",
    duplicate: "이미 담긴 장소예요",
    full: "스탬프 코스는 최대 6개까지 담을 수 있어요",
    invalidPlace: "장소 정보를 확인할 수 없어요",
  },
  linkedPlaces: {
    loading: "근처 장소를 찾고 있어요.",
    error: "근처 장소를 불러오지 못했어요.",
    retry: "다시 시도",
    empty: "반경 1km 안에 연계 장소가 없어요.",
    listLabel: "근처 연계 장소",
    reference: (placeName: string): string => `${placeName} 기준`,
    radius: "반경 1km",
    noReference: "코스에 담긴 서울에디션 장소가 없어요.",
    tabsLabel: "추천 기준 서울에디션 장소",
    // 개수를 아직 모르면(불러오는 중·실패) null이다.
    title: (count: number | null): string =>
      count === null ? "근처 추천 장소" : `근처 추천 장소 ${count}곳`,
    referenceCaption: (placeName: string): string => `${placeName} 기준 · 반경 1km`,
    panelTitle: "서울에디션25 장소",
    bodyLabel: "연계 장소 추천",
  },
} as const;

export type ExplorationMessages = MessagesOf<typeof EXPLORATION_MESSAGES_KO>;
