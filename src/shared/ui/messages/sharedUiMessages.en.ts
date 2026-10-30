import type { SharedUiMessages } from "./sharedUiMessages.ko";

// 검수 전 초안. 키는 ko와 같아야 한다(satisfies가 확인).
export const SHARED_UI_MESSAGES_EN = {
  panel: {
    close: "Close",
    resizeHandle: "Resize panel",
  },
  localeSwitch: {
    label: "Language",
  },
} as const satisfies SharedUiMessages;
