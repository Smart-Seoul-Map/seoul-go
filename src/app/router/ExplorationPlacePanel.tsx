import type { ReactElement } from "react";

import { StampCourseSummary, useStampCourseStore } from "@features/course";
import type { ExplorationPlacePanelProps } from "@features/exploration";
import { GuideHelpButton } from "@features/guide";
import { MapPlaceDetailPanel } from "@features/places";

import { SELECTION_YEAR_HELP_LABEL } from "./guideTopicLinks";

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
          <GuideHelpButton ariaLabel={SELECTION_YEAR_HELP_LABEL} onClick={onSelectionYearHelp} />
        )
      }
      place={{
        title: place.name,
        description: place.description,
        selectionYear: place.selectionYear,
        image: { src: place.imageUrl, alt: `${place.name} 대표 이미지` },
      }}
      onAddToCourse={onAddToCourse ? () => onAddToCourse(place) : undefined}
      onClose={onClose}
    />
  );
}
