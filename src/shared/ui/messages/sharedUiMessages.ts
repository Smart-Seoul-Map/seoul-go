import type { LocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { SHARED_UI_MESSAGES_EN } from "./sharedUiMessages.en";
import { SHARED_UI_MESSAGES_KO, type SharedUiMessages } from "./sharedUiMessages.ko";

export const SHARED_UI_MESSAGES: LocalizedMessages<SharedUiMessages> = {
  ko: SHARED_UI_MESSAGES_KO,
  en: SHARED_UI_MESSAGES_EN,
};
