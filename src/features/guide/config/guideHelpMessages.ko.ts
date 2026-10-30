import type { MessagesOf } from "@shared/lib/i18n/localizedMessages";

// 도움말 패널·입구 화면 문구. 주제 질문·답은 guideMessages.ko.ts에 있다.
export const GUIDE_HELP_MESSAGES_KO = {
  panelTitle: "도움말",
  panelBodyLabel: "도움말 내용",
  openButton: "도움말 열기",
  inputLabel: "해치에게 물어보기",
  inputPlaceholder: "해치에게 물어봐",
  submit: "보내기",
  chipsTitle: "이런 걸 물어볼 수 있어",
  alternativesTitle: "혹시 이거?",
  unknown: "그건 잘 모르겠어. 아래에서 골라 줘",
  showAll: "전체 보기",
  showHome: "처음으로",
  categories: { usage: "사용법", concept: "개념", theme: "테마" },
  // REQ-F-010 AI 주제 찾기 문구(모두 잠정).
  ai: {
    offerTitle: "AI로 더 잘 찾기",
    offerBody:
      "크롬에 들어 있는 AI가 말을 바꿔 물어도 맞는 도움말을 골라 줘. 물어본 말은 이 기기 밖으로 나가지 않아.",
    offerNote:
      "처음 한 번 AI 모델을 내려받아. 크기는 크롬이 정하고, 저장 공간이 22GB 이상 남아 있어야 해. 와이파이처럼 데이터 요금이 없는 연결에서 받아져.",
    accept: "AI로 더 잘 찾기",
    decline: "다음에",
    downloading: "AI 준비 중",
    turnOn: "AI 찾기 켜기",
    finding: "해치가 찾고 있어",
    foundByAi: "AI로 찾음",
  },
} as const;

export type GuideHelpMessages = MessagesOf<typeof GUIDE_HELP_MESSAGES_KO>;
