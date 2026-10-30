import { useState, type ReactElement, type ReactNode } from "react";

import { getSelectionYearBadgeTone } from "@shared/constants/selectionYearBadge";
import { track } from "@shared/lib/analytics/analytics";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { useRomanizedName } from "@shared/lib/i18n/useRomanizedName";
import { AppBadge } from "@shared/ui/badge";
import { AppButton } from "@shared/ui/button";
import { AppTabs } from "@shared/ui/tabs";
import {
  AppResponsivePanel,
  FLOATING_PANEL_SIDE_OPTIONS,
  FLOATING_PANEL_SHEET_OPTIONS,
  type PanelSnapPoint,
} from "@shared/ui/responsive-panel";
import { AppCaption, AppHeading, AppText } from "@shared/ui/typography";
import { EXPLORATION_MESSAGES } from "../config/explorationMessages";
import type { LinkedPlaceReference } from "../domain/linkedPlaceReference";
import type { ExplorationPanelLifecycleProps } from "./ExplorationPage";
import "./linked-places.css";

export type LinkedNearbyPlace = { id: string; name: string; themeId: string; themeName: string };

export type LinkedPlacesContentProps = {
  references: readonly LinkedPlaceReference[];
  selected: LinkedPlaceReference | null;
  places: readonly LinkedNearbyPlace[];
  isLoading: boolean;
  isError: boolean;
  onSelect: (id: string) => void;
  onRetry: () => void;
  // 테마 배지 오른쪽 자리(도움말 "?"). app이 채운다.
  renderThemeHelp?: (place: LinkedNearbyPlace) => ReactNode;
};

function ReferenceImage({ imageUrl }: { imageUrl?: string }): ReactElement {
  const [failedSrc, setFailedSrc] = useState<string | undefined>();
  return (
    <img
      className="LinkedPlacesReferenceImage"
      alt=""
      width={64}
      height={64}
      draggable={false}
      src={imageUrl && imageUrl !== failedSrc ? imageUrl : "/images/seoul-characters/hachi.png"}
      onError={() => setFailedSrc(imageUrl)}
    />
  );
}

// 영어 화면에서만 장소 이름 아래 로마자 한 줄을 둔다.
function RomanizedPlaceName({ name }: { name: string }): ReactElement | null {
  const romanizedName = useRomanizedName(name);

  return romanizedName ? <AppCaption as="span">{romanizedName}</AppCaption> : null;
}

function NearbyPlaceList({
  selected,
  places,
  isLoading,
  isError,
  onRetry,
  renderThemeHelp,
}: Pick<
  LinkedPlacesContentProps,
  "selected" | "places" | "isLoading" | "isError" | "onRetry" | "renderThemeHelp"
>): ReactElement {
  const messages = useLocalizedMessages(EXPLORATION_MESSAGES).linkedPlaces;
  if (isLoading)
    return (
      <p className="LinkedPlacesState" role="status">
        <AppText as="span" tone="muted">
          {messages.loading}
        </AppText>
      </p>
    );
  if (isError)
    return (
      <div className="LinkedPlacesState">
        <p role="alert">
          <AppText as="span" tone="muted">
            {messages.error}
          </AppText>
        </p>
        <AppButton variant="outline" onClick={onRetry}>
          {messages.retry}
        </AppButton>
      </div>
    );
  if (places.length === 0)
    return (
      <p className="LinkedPlacesState" role="status">
        <AppText as="span" tone="muted">
          {messages.empty}
        </AppText>
      </p>
    );
  return (
    <ul className="LinkedPlacesList" aria-label={messages.listLabel}>
      {places.map((place) => (
        <li
          className="LinkedPlacesCard"
          key={place.id}
          onClick={() => track({ name: "linked_place_card_press", placeId: place.id })}
        >
          <AppCaption as="span">{messages.reference(selected?.name ?? "")}</AppCaption>
          <AppHeading as="h3" size="sm">
            {place.name}
          </AppHeading>
          <RomanizedPlaceName name={place.name} />
          <div className="LinkedPlacesCardMeta">
            <AppBadge size="xs" tone="brand" variant="weak">
              {place.themeName}
            </AppBadge>
            {renderThemeHelp?.(place)}
            <AppBadge size="xs" tone="neutral" variant="weak">
              {messages.radius}
            </AppBadge>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function LinkedPlacesContent(props: LinkedPlacesContentProps): ReactElement {
  const { references, selected, places, isLoading, isError, onSelect } = props;
  const messages = useLocalizedMessages(EXPLORATION_MESSAGES).linkedPlaces;
  if (!selected)
    return (
      <p className="LinkedPlacesState" role="status">
        <AppText as="span" tone="muted">
          {messages.noReference}
        </AppText>
      </p>
    );
  return (
    <AppTabs.Root
      className="LinkedPlacesTabs"
      variant="card"
      value={selected.id}
      onValueChange={onSelect}
    >
      <AppTabs.List aria-label={messages.tabsLabel}>
        {references.map((place) => (
          <AppTabs.Trigger key={place.id} value={place.id} className="LinkedPlacesReference">
            <ReferenceImage imageUrl={place.imageUrl} />
            <span className="LinkedPlacesReferenceCopy">
              {place.selectionYear !== undefined && (
                <AppBadge
                  size="number-sm"
                  tone={getSelectionYearBadgeTone(place.selectionYear)}
                  variant="solid"
                  textPolicy="singleLine"
                >
                  {place.selectionYear}
                </AppBadge>
              )}
              <span className="LinkedPlacesReferenceName">{place.name}</span>
            </span>
          </AppTabs.Trigger>
        ))}
      </AppTabs.List>
      {references.map((place) => (
        <AppTabs.Content key={place.id} value={place.id}>
          {place.id === selected.id && (
            <>
              <div className="LinkedPlacesListHeading">
                <AppHeading as="h2" size="sm">
                  {messages.title(!isLoading && !isError ? places.length : null)}
                </AppHeading>
                <AppCaption>{messages.referenceCaption(selected.name)}</AppCaption>
              </div>
              <NearbyPlaceList {...props} />
            </>
          )}
        </AppTabs.Content>
      ))}
    </AppTabs.Root>
  );
}

export function LinkedPlacesPanel({
  open = true,
  onClose,
  onExitComplete,
  returnFocus,
  ...content
}: LinkedPlacesContentProps & ExplorationPanelLifecycleProps): ReactElement {
  const messages = useLocalizedMessages(EXPLORATION_MESSAGES).linkedPlaces;
  const [activeSnapPoint, setActiveSnapPoint] = useState<PanelSnapPoint | null>(
    FLOATING_PANEL_SHEET_OPTIONS.snapPoints[0]
  );
  return (
    <AppResponsivePanel.Root
      open={open}
      modal={false}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      sidePanelRootProps={FLOATING_PANEL_SIDE_OPTIONS}
      bottomSheetRootProps={{
        ...FLOATING_PANEL_SHEET_OPTIONS,
        activeSnapPoint,
        setActiveSnapPoint,
      }}
    >
      <AppResponsivePanel.Content
        className="LinkedPlacesPanel"
        title={messages.panelTitle}
        width="var(--sg-detail-width)"
        onExitComplete={onExitComplete}
        returnFocus={returnFocus}
        showHandle
      >
        <AppResponsivePanel.Body className="LinkedPlacesBody" aria-label={messages.bodyLabel}>
          <LinkedPlacesContent {...content} />
        </AppResponsivePanel.Body>
      </AppResponsivePanel.Content>
    </AppResponsivePanel.Root>
  );
}
