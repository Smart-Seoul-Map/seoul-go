import type { EntryMessages } from "./entryMessages.ko";

// 검수 전 초안. 키·함수 인자는 ko와 같아야 한다(satisfies가 확인).
export const ENTRY_MESSAGES_EN = {
  page: {
    sceneLabel: "Seoul GO entry screen",
    startPointButton: "Pick a start",
  },
  scene: {
    start: "Start exploring Seoul",
    space: "Seoul exploration space",
    visitPlace: (placeName: string): string => `Visit ${placeName}`,
  },
  speech: {
    speaker: "Haechi",
    intro: "Shall we find the special places of Seoul Edition 25 and start exploring?",
    firstNumber: (numbers: readonly number[]): string =>
      `You got ${numbers.map((number) => `#${number}`).join(", ")}! Now you can throw a dart at these number lines on the map.`,
  },
  toast: {
    numberRequired: "Visit places to collect numbers, then throw darts at their lines",
    rouletteNumberRequired: "Visit places to collect numbers, then pick a start on their lines",
    numberReward: "Numbers added",
    numberRewardAction: "Play darts",
  },
  // 버튼은 가로 104px라 짧게 쓴다. 줄바꿈 \n·강조 [[ ]]·{pointerAction} 자리는 ko와 같다.
  firstEntryGuide: {
    next: "Next",
    confirm: "OK",
    pointerAction: { mouse: "Click", touch: "Tap" },
    stepText: {
      moveTitle: "{pointerAction} the map to move\nand check out places!",
      moveTip: "Tip! [[Nearby picks]] show theme places\nwithin 1 km right away!",
      numberTitle: "Check a place\nto get two numbers!",
      numberTip: "Tip! Numbers are lines on the grid map.\nDarts only go on [[your lines]]!",
      dartTitle: "Throw a dart at a number line\nto draw a district!",
      dartTip: "Tip! Once the dart sets the [[district]],\nyour exploration starts there!",
    },
  },
  numberGuide: {
    title: "Number guide",
    close: "Close",
    heroAlt:
      "Seoul is divided into small 1 km squares, and these numbers mark each row and column.",
    heroCaption: "Each square gets its own number.",
    clueLead: "The numbers you get from visiting places are",
    cluePrefix: "your ",
    clueAccent: "clues to where you'll explore",
    clueSuffix: " in Seoul Tambang GO!",
    nationalPointTitle: "Want to learn about real National Point Numbers?",
    nationalPointDescription:
      "A national address system that marks locations on a 10 m grid across the country.",
    nationalPointLinkLabel: "National Point Number",
    helpLink: "View help",
  },
  numbersPanel: {
    title: "Numbers",
    trigger: "My numbers",
    toggle: (isOpen: boolean, count: number): string =>
      `${isOpen ? "Collapse" : "Open"} my numbers, ${count} collected`,
    guideButton: "Number guide",
    collapse: "Collapse my numbers",
    empty: "No numbers yet.",
    listLabel: "Collected numbers",
  },
  dart: {
    close: "Close grid number darts",
    prompt: { before: "Shall we shoot an ", accent: "arrow", after: " at the Seoul map?" },
    hint: {
      before: "Hit the map to get the ",
      accent: "Seoul grid number",
      after: " where today's exploration starts.",
    },
    gridNumberTitle: "What's a grid number?",
    gridNumberDescription:
      "Seoul is split into equal squares, each with its own number, to guide your exploration.",
    arrowHint: "Click the arrow to shoot it at the Seoul map!",
    shootArrow: "Shoot arrow",
    result: {
      badge: "Today's start",
      flow: "Grid → District",
      locatedIn: (districtName: string): string => `This square is in ${districtName}.`,
      startHere: "Today's exploration starts here.",
      start: (districtName: string): string => `Explore ${districtName} →`,
      retry: "Draw again",
      fallbackDistrict: "Seoul",
    },
  },
  roulette: {
    visitedPlaceInfo: (placeName: string): string => `View ${placeName} info`,
  },
  // 공식 영문명을 확인하기 전이라 이름을 새로 짓지 않는다(서울물빛나루는 테마 영문 초안을 따름).
  assetPlaces: {
    hanok: {
      description:
        "Discover Seoul's public hanok and hanok experiences. On Smart Seoul Map, you can check where public hanok are and what to know before visiting.",
      mapLinkLabel: "View hanok on the map",
    },
    waterfront: {
      description:
        "Discover Seoul Mulbit Naru, waterfront hubs where you can rest and have fun by the water. On Smart Seoul Map, you can check where they are.",
      mapLinkLabel: "View Seoul Mulbit Naru on the map",
    },
    store: {
      description:
        "Drop by when you feel lonely and share what's on your mind, as easily as visiting a convenience store. On Smart Seoul Map, you can check where these spots are.",
      mapLinkLabel: "View these spots on the map",
    },
  },
} as const satisfies EntryMessages;
