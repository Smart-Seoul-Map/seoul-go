import type { MessagesOf } from "@shared/lib/i18n/localizedMessages";

// 인트로 화면 문구(장면·해치 대사·토스트·첫 진입 가이드·번호 안내·번호 패널·다트·뽑기·에셋 장소 설명)를 한곳에 모은다.
export const ENTRY_MESSAGES_KO = {
  page: {
    sceneLabel: "서울고 탐색 진입 화면",
    startPointButton: "시작 지점 뽑기",
  },
  scene: {
    start: "서울 탐방 시작하기",
    space: "서울 탐방 공간",
    visitPlace: (placeName: string): string => `${placeName} 방문`,
  },
  speech: {
    speaker: "해치",
    intro: "서울에디션25의 특별한 장소를 찾아 탐방을 시작해 볼까?",
    firstNumber: (numbers: readonly number[]): string =>
      `${numbers.map((number) => `${number}번`).join(", ")}을 얻었어! 이제 지도에서 이 번호 줄에 다트를 던질 수 있어.`,
  },
  toast: {
    numberRequired: "장소를 방문해 번호를 모으면, 그 번호 줄에 다트를 던질 수 있어요",
    rouletteNumberRequired:
      "장소를 방문해 번호를 모으면, 그 번호 줄 위에서 시작 지점을 뽑을 수 있어요",
    numberReward: "번호를 추가했어요",
    numberRewardAction: "다트게임하기",
  },
  // 첫 진입 가이드 오버레이. 줄바꿈은 \n, 강조는 [[ ]], {pointerAction}은 기기에 따라 클릭·터치로 바꾼다.
  firstEntryGuide: {
    next: "다음",
    confirm: "확인",
    pointerAction: { mouse: "클릭", touch: "터치" },
    stepText: {
      moveTitle: "지도를 {pointerAction}해 이동하고\n장소를 확인해 보세요!",
      moveTip: "Tip! [[근처 추천 장소]]에서 1km 안의\n테마 장소를 바로 볼 수 있어요!",
      numberTitle: "장소를 확인하면\n번호를 두 개 받아요!",
      numberTip: "Tip! 번호는 격자지도의 줄 번호예요.\n[[모은 줄]]에만 다트를 던질 수 있어요!",
      dartTitle: "번호 줄에 다트를 던져\n자치구를 추첨해 보세요!",
      dartTip: "Tip! 다트가 꽂힌 칸의 [[자치구]]가 확정되면\n그곳에서 탐색을 시작해요!",
    },
  },
  // 내 번호의 "!"로 여는 번호 안내 팝업. 격자번호가 무엇인지 설명한다.
  numberGuide: {
    title: "번호 안내",
    close: "닫기",
    heroAlt: "서울을 1km의 작은 격자로 나누고, 가로 세로를 지정하기 위해 사용하는 번호예요.",
    heroCaption: "격자마다 서로 다른 번호를 부여해요.",
    clueLead: "장소를 방문해 얻은 번호는",
    cluePrefix: "서울탐방GO에서 ",
    clueAccent: "탐방할 위치를 찾는 단서",
    clueSuffix: "예요!",
    nationalPointTitle: "실제 국가지점번호도 알아볼까요?",
    nationalPointDescription:
      "국토를 10m 간격의 격자로 구분해 위치를 표시하는 국가 주소정보체계예요.",
    nationalPointLinkLabel: "국가지점번호",
    helpLink: "도움말 보기",
  },
  numbersPanel: {
    title: "번호",
    trigger: "내 번호",
    toggle: (isOpen: boolean, count: number): string =>
      `내 번호 ${isOpen ? "접기" : "열기"}, ${count}개 획득`,
    guideButton: "번호 안내",
    collapse: "내 번호 접기",
    empty: "아직 획득한 번호가 없어요.",
    listLabel: "획득한 숫자",
  },
  dart: {
    close: "격자번호 다트 닫기",
    // 강조 글자가 섞인 문장은 앞·강조·뒤로 나눈다. 띄어쓰기도 조각에 그대로 둔다.
    prompt: { before: "서울 지도에 ", accent: "화살을", after: " 쏴 볼까요?" },
    hint: {
      before: "명중하면 오늘 탐방을 시작할 ",
      accent: "서울의 격자번호",
      after: "가 정해져요.",
    },
    gridNumberTitle: "격자번호란?",
    gridNumberDescription: "서울을 일정한 칸으로 나누고 각 칸에 번호를 부여한 탐방 기준이에요.",
    arrowHint: "화살을 클릭해 서울 지도로 쏴보세요!",
    shootArrow: "화살 쏘기",
    result: {
      badge: "오늘의 시작점",
      flow: "격자 → 자치구",
      locatedIn: (districtName: string): string => `이 격자는 ${districtName}에 위치해 있어요.`,
      startHere: "이곳에서 오늘의 탐방을 시작합니다.",
      start: (districtName: string): string => `${districtName}에서 탐방 시작 →`,
      retry: "다시 추첨하기",
      // 자치구를 찾지 못한 칸에 쓰는 이름.
      fallbackDistrict: "서울",
    },
  },
  roulette: {
    visitedPlaceInfo: (placeName: string): string => `${placeName} 정보 보기`,
  },
  // 에셋 장소 이름(고유명사)과 지도 주소는 entryAssetPlaces에 있다.
  assetPlaces: {
    hanok: {
      description:
        "서울의 공공한옥과 한옥체험 정보를 만나보세요. 스마트서울맵에서 공공한옥 위치와 방문 시 유의사항을 확인할 수 있어요.",
      mapLinkLabel: "한옥체험 지도 보기",
    },
    waterfront: {
      description:
        "물길 곁에서 쉬고 즐길 수 있는 수변활력거점, 서울물빛나루 정보를 만나보세요. 스마트서울맵에서 서울물빛나루 위치를 확인할 수 있어요.",
      mapLinkLabel: "서울물빛나루 지도 보기",
    },
    store: {
      description:
        "외로울 때 편의점처럼 편하게 들러 마음을 털어놓을 수 있는 서울마음편의점 정보를 만나보세요. 스마트서울맵에서 서울마음편의점 위치를 확인할 수 있어요.",
      mapLinkLabel: "서울마음편의점 지도 보기",
    },
  },
} as const;

export type EntryMessages = MessagesOf<typeof ENTRY_MESSAGES_KO>;
