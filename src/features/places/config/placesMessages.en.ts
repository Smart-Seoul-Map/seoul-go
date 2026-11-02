import type { PlacesMessages } from "./placesMessages.ko";

// 검수 전 초안. 키·함수 인자는 ko와 같아야 한다(satisfies가 확인).
export const PLACES_MESSAGES_EN = {
  detail: {
    bodyLabel: "Place details",
    imagePending: "Image coming soon",
    subtitle: "Here's what you'll find while exploring!",
    newTab: (label: string): string => `${label} (opens in a new tab)`,
    newTabTitle: "Opens in a new tab",
    search: (name: string): string => `Search ${name}`,
    searchTitle: "Search",
    searchMenu: { NAVER: "Search Naver", GOOGLE_IMAGE: "Search Google Images" },
    addToCourse: "Add to course",
    courseDone: "In your course",
    stamp: "Stamp",
    stampAcquired: "Collected",
    stampPending: "Not collected yet",
  },
} as const satisfies PlacesMessages;
