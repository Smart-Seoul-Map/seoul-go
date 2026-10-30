import { ENTRY_MESSAGES_KO } from "./entryMessages.ko";

export const ENTRY_NATIONAL_POINT_LINK = {
  // 화면 라벨은 사전(numberGuide.nationalPointLinkLabel)에서 꺼낸다. 이 값은 기존 테스트가 읽는 한국어 이름이다.
  label: ENTRY_MESSAGES_KO.numberGuide.nationalPointLinkLabel,
  href: "https://www.juso.go.kr/introduction/NationalPoint",
} as const;
