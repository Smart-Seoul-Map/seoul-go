import type { MessagesOf } from "@shared/lib/i18n/localizedMessages";

export const SHARED_UI_MESSAGES_KO = {
  panel: {
    close: "닫기",
    resizeHandle: "패널 높이 조절",
  },
  localeSwitch: {
    label: "언어",
  },
} as const;

export type SharedUiMessages = MessagesOf<typeof SHARED_UI_MESSAGES_KO>;
