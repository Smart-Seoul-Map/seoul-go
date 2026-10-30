import type { LocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { COURSE_MESSAGES_EN } from "./courseMessages.en";
import { COURSE_MESSAGES_KO, type CourseMessages } from "./courseMessages.ko";

export const COURSE_MESSAGES: LocalizedMessages<CourseMessages> = {
  ko: COURSE_MESSAGES_KO,
  en: COURSE_MESSAGES_EN,
};
