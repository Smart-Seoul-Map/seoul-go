import type { LocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { PLACES_MESSAGES_EN } from "./placesMessages.en";
import { PLACES_MESSAGES_KO, type PlacesMessages } from "./placesMessages.ko";

export const PLACES_MESSAGES: LocalizedMessages<PlacesMessages> = {
  ko: PLACES_MESSAGES_KO,
  en: PLACES_MESSAGES_EN,
};
