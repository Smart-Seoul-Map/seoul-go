import type { LocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { APP_MESSAGES_EN } from "./appMessages.en";
import { APP_MESSAGES_KO, type AppMessages } from "./appMessages.ko";

export const APP_MESSAGES: LocalizedMessages<AppMessages> = {
  ko: APP_MESSAGES_KO,
  en: APP_MESSAGES_EN,
};
