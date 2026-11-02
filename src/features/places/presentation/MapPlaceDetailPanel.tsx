import { useState } from "react";
import type { FocusEvent, KeyboardEvent, ReactElement, ReactNode } from "react";

import type { ExternalSearchProviderId } from "@shared/constants/externalSearch";
import { openExternalSearch } from "@shared/lib/externalSearch/externalSearchUrl";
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

// 검색 목록의 제공자와 순서. 항목 이름은 사전(detail.searchMenu)에서 꺼낸다.
const SEARCH_MENU_PROVIDER_IDS = [
  "NAVER",
  "GOOGLE_IMAGE",
] as const satisfies readonly ExternalSearchProviderId[];

function PlaceSearchMenu({ title }: { title: string }): ReactElement {
  const messages = useLocalizedMessages(PLACES_MESSAGES).detail;
  const [isOpen, setIsOpen] = useState(false);

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setIsOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || !isOpen) return;
    event.stopPropagation();
    setIsOpen(false);
  };

  const handleSelect = (providerId: ExternalSearchProviderId) => {
    openExternalSearch(providerId, title);
    setIsOpen(false);
  };

  return (
    <AppBox
      className="MapPlaceDetailSearchMenu"
      position="relative"
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        className="MapPlaceDetailSearch"
        aria-label={messages.search(title)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={messages.searchTitle}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span aria-hidden="true" className="MapPlaceDetailSearchIcon" />
      </button>
      <AppBox
        className="MapPlaceDetailSearchList"
        data-open={isOpen}
        aria-hidden={!isOpen}
        inert={!isOpen}
        position="absolute"
        top="100%"
        right={0}
        zIndex={1}
        display="grid"
        minWidth="max-content"
        mt="spacing.1"
        p="spacing.1"
        bg="bg.surfacePaper"
        borderColor="stroke.weak"
        borderWidth="strokeWidth.surface"
        borderRadius="radius.4_5"
        boxShadow="shadow.raised"
      >
        <AppBox role="menu" display="flex" flexDirection="column" minHeight="0" overflowY="hidden">
          {SEARCH_MENU_PROVIDER_IDS.map((providerId) => (
            <AppButton
              key={providerId}
              role="menuitem"
              variant="ghost"
              size="sm"
              onClick={() => handleSelect(providerId)}
            >
              {messages.searchMenu[providerId]}
            </AppButton>
          ))}
        </AppBox>
      </AppBox>
    </AppBox>
  );
}

function PlaceDetailActions({ place }: Pick<MapPlaceDetailPanelProps, "place">): ReactElement {
  return (
    <div className="PlaceDetailToolbar">
      <PlaceSearchMenu title={place.title} />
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
