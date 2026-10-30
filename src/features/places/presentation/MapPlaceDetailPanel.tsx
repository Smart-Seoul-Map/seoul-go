import type { ReactElement, ReactNode } from "react";

import { buildExternalSearchUrl } from "@shared/lib/externalSearch/externalSearchUrl";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppBox } from "@shared/ui/box";
import { AppButton } from "@shared/ui/button";
import {
  AppResponsivePanel,
  type AppResponsivePanelContentProps,
} from "@shared/ui/responsive-panel";
import { AppText } from "@shared/ui/typography";
import { PLACES_MESSAGES } from "../config/placesMessages";
import type { PlaceDetailCardProps } from "./PlaceDetailCard";
import { PlaceDetailHeaderMeta } from "./PlaceDetailHeaderMeta";
import { PlaceDetailPanel } from "./PlaceDetailPanel";
import "./map-place-detail-panel.css";

export type MapPlaceDetailPanelProps = Pick<
  AppResponsivePanelContentProps,
  "onExitComplete" | "returnFocus"
> & {
  open?: boolean;
  place: Pick<PlaceDetailCardProps, "title" | "image" | "description"> & {
    selectionYear?: number | string;
  };
  isStampAcquired?: boolean;
  mobileAboveContent?: ReactNode;
  selectionYearHelp?: ReactNode;
  onClose: () => void;
  onAddToCourse?: () => void;
};

function PlaceDetailActions({ place }: Pick<MapPlaceDetailPanelProps, "place">): ReactElement {
  const messages = useLocalizedMessages(PLACES_MESSAGES);
  return (
    <div className="PlaceDetailToolbar">
      <a
        className="MapPlaceDetailSearch"
        href={buildExternalSearchUrl("NAVER", place.title)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={messages.detail.naverSearch(place.title)}
        title={messages.detail.naverSearchTitle}
      >
        <span aria-hidden="true" className="MapPlaceDetailSearchIcon" />
      </a>
      <AppResponsivePanel.CloseButton iconOnly />
    </div>
  );
}

export function MapPlaceDetailPanel({
  place,
  isStampAcquired = false,
  mobileAboveContent,
  selectionYearHelp,
  onClose,
  onAddToCourse,
  open = true,
  onExitComplete,
  returnFocus,
}: MapPlaceDetailPanelProps): ReactElement {
  const messages = useLocalizedMessages(PLACES_MESSAGES);

  return (
    <PlaceDetailPanel
      open={open}
      onExitComplete={onExitComplete}
      returnFocus={returnFocus}
      modal={false}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      className="MapPlaceDetailPanel"
      mobileAboveContent={mobileAboveContent}
      place={{
        ...place,
        subtitle: "",
      }}
      headerTrailing={
        <>
          <PlaceDetailHeaderMeta selectionYear={place.selectionYear} help={selectionYearHelp} />
          <PlaceDetailActions place={place} />
        </>
      }
      footer={
        <AppButton
          className="MapPlaceDetailAddButton"
          data-acquired={isStampAcquired}
          variant="primary"
          size="lg"
          disabled={!onAddToCourse}
          onClick={onAddToCourse}
        >
          {isStampAcquired ? messages.detail.courseDone : messages.detail.addToCourse}
        </AppButton>
      }
    >
      <AppBox
        className="MapPlaceDetailStamp"
        bg="bg.surfacePaper"
        borderColor="stroke.weak"
        borderWidth="strokeWidth.surface"
        borderRadius="radius.4"
        boxShadow="shadow.raised"
        px="spacing.4"
        py="spacing.3"
      >
        <AppText role="supporting" tone="muted">
          {messages.detail.stamp}
        </AppText>
        <AppText role="supporting">
          {isStampAcquired ? messages.detail.stampAcquired : messages.detail.stampPending}
        </AppText>
      </AppBox>
    </PlaceDetailPanel>
  );
}
