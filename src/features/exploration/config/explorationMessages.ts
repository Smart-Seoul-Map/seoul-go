import type { LocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { EXPLORATION_MESSAGES_EN } from "./explorationMessages.en";
import { EXPLORATION_MESSAGES_KO, type ExplorationMessages } from "./explorationMessages.ko";

export const EXPLORATION_MESSAGES: LocalizedMessages<ExplorationMessages> = {
  ko: EXPLORATION_MESSAGES_KO,
  en: EXPLORATION_MESSAGES_EN,
};
