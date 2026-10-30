import type { LocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { ENTRY_MESSAGES_EN } from "./entryMessages.en";
import { ENTRY_MESSAGES_KO, type EntryMessages } from "./entryMessages.ko";

export const ENTRY_MESSAGES: LocalizedMessages<EntryMessages> = {
  ko: ENTRY_MESSAGES_KO,
  en: ENTRY_MESSAGES_EN,
};
