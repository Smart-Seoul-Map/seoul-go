import type { ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppBox } from "@shared/ui/box";
import { AppButton } from "@shared/ui/button";
import { useStampCourseStore } from "../application/useStampCourseStore";
import { COURSE_MESSAGES } from "../config/courseMessages";
import "./stamp-course-summary.css";

type StampCourseSummaryProps = {
  onOpen?: () => void;
};

export function StampCourseSummary({ onOpen }: StampCourseSummaryProps): ReactElement {
  const messages = useLocalizedMessages(COURSE_MESSAGES);
  const count = useStampCourseStore((state) => state.places.length);

  return (
    <AppBox
      className="StampCourseSummary"
      bg="bg.surfacePaper"
      borderColor="stroke.weak"
      borderWidth="strokeWidth.surface"
      borderRadius="radius.5"
      boxShadow="shadow.raised"
    >
      <span className="StampCourseSummaryLabel">
        <span role="status" aria-live="polite">
          {messages.summary.count(count)}
        </span>
        <span aria-hidden="true"> · </span>
        <span>{messages.summary.open}</span>
      </span>
      <AppButton
        className="StampCourseSummaryButton"
        variant="secondary"
        aria-label={messages.summary.open}
        aria-disabled={!onOpen || undefined}
        aria-haspopup="dialog"
        onClick={onOpen}
        title={messages.summary.open}
      >
        <span className="StampCourseSummaryIcon" aria-hidden="true" />
      </AppButton>
    </AppBox>
  );
}
