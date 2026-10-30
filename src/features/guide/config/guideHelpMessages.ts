import type { LocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { GUIDE_HELP_MESSAGES_EN } from "./guideHelpMessages.en";
import { GUIDE_HELP_MESSAGES_KO, type GuideHelpMessages } from "./guideHelpMessages.ko";

export const GUIDE_HELP_MESSAGES: LocalizedMessages<GuideHelpMessages> = {
  ko: GUIDE_HELP_MESSAGES_KO,
  en: GUIDE_HELP_MESSAGES_EN,
};
