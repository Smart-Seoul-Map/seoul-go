import type { ReactElement } from "react";

import { APP_MESSAGES } from "@app/i18n/appMessages";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { StampCourseSummary, useStampCourseStore } from "@features/course";
import type { ExplorationPlacePanelProps } from "@features/exploration";
import { GuideHelpButton } from "@features/guide";
import { MapPlaceDetailPanel } from "@features/places";

type ExplorationPlacePanelRouteProps = ExplorationPlacePanelProps & {
  onSelectionYearHelp?: () => void;
};

export function ExplorationPlacePanel({
  place,
  onAddToCourse,
  onClose,
  onOpenCourse,
  open,
  onExitComplete,
  returnFocus,
  onSelectionYearHelp,
}: ExplorationPlacePanelRouteProps): ReactElement {
  const messages = useLocalizedMessages(APP_MESSAGES);
  const isStampAcquired = useStampCourseStore((state) =>
    state.places.some((savedPlace) => savedPlace.id === place.id)
  );

  return (
    <MapPlaceDetailPanel
      open={open}
      onExitComplete={onExitComplete}
      returnFocus={returnFocus}
      isStampAcquired={isStampAcquired}
      mobileAboveContent={<StampCourseSummary onOpen={onOpenCourse} />}
      selectionYearHelp={
        onSelectionYearHelp && (
          <GuideHelpButton ariaLabel={messages.selectionYearHelp} onClick={onSelectionYearHelp} />
        )
      }
      place={{
        title: place.name,
        description: place.description,
        selectionYear: place.selectionYear,
        image: { src: place.imageUrl, alt: messages.placeImageAlt(place.name) },
      }}
      onAddToCourse={onAddToCourse ? () => onAddToCourse(place) : undefined}
      onClose={onClose}
    />
  );
}
