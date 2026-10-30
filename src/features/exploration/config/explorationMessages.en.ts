import type { ExplorationMessages } from "./explorationMessages.ko";

// 검수 전 초안. 키·함수 인자는 ko와 같아야 한다(satisfies가 확인).
export const EXPLORATION_MESSAGES_EN = {
  callout: {
    initial: {
      message: "Showing places picked by Seoul citizens.",
      description: "Explore freely, starting with the places nearby.",
    },
    linked: {
      message: "We found places worth visiting nearby.",
      reference: (placeName: string): string => `Near ${placeName} · Within 1 km`,
    },
    expand: "Show tip",
    collapse: "Hide tip",
  },
  page: {
    mainLabel: "Explore the Seoul map",
    mapStageLabel: "Seoul map",
    nearbyButton: "Nearby picks",
    themeCountListLabel: "Places by theme",
  },
  map: {
    label: "Seoul map",
    markerLoadError: "Couldn't load place markers.",
    joystick: "Move character",
  },
  districtBadge: (districtName: string): string => `Now exploring ${districtName}`,
  themeBadge: (name: string, visitedCount: number, totalCount: number): string =>
    `${name}: ${visitedCount} of ${totalCount} places`,
  imageYearMarker: (name: string, selectionYear?: number): string =>
    selectionYear === undefined ? `Go to ${name}` : `Go to ${name}, selected in ${selectionYear}`,
  offscreen: (name: string): string => `Direction to ${name}`,
  placeCard: {
    imageAlt: (name: string): string => `Photo of ${name}`,
    addToCourse: "Add to course",
  },
  courseToast: {
    added: "Added to your stamp course",
    duplicate: "Already in your course",
    full: "A stamp course can hold up to 6 places",
    invalidPlace: "Can't check this place's info",
  },
  linkedPlaces: {
    loading: "Finding places nearby.",
    error: "Couldn't load places nearby.",
    retry: "Try again",
    empty: "No linked places within 1 km.",
    listLabel: "Linked places nearby",
    reference: (placeName: string): string => `Near ${placeName}`,
    radius: "Within 1 km",
    noReference: "No Seoul Edition places in your course yet.",
    tabsLabel: "Seoul Edition places for picks",
    title: (count: number | null): string =>
      count === null ? "Nearby picks" : `Nearby picks (${count})`,
    referenceCaption: (placeName: string): string => `Near ${placeName} · Within 1 km`,
    panelTitle: "Seoul Edition 25 places",
    bodyLabel: "Linked place picks",
  },
} as const satisfies ExplorationMessages;
