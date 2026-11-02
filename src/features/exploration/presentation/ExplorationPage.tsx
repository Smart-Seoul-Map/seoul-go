import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";

import "./ExplorationPage.css";

import type { MapMarkerFeatureCollection } from "@shared/lib/maplibre/mapMarkerFeature";
import { createEmptyMapMarkerFeatureCollection } from "@shared/lib/maplibre/mapMarkerFeature";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { useAppToast } from "@shared/ui/toast";
import { AppBox } from "@shared/ui/box";
import { AppButton } from "@shared/ui/button";
import { AppLocaleSwitch } from "@shared/ui/locale-switch";
import { useIsMobileViewport } from "@shared/lib/responsive/useIsMobileViewport";

import type { ExplorationPlaceMarkerSelection } from "../application/explorationPlaceMarkers";
import { createRevealedPlaceMarkers } from "../application/explorationPlaceMarkerReveal";
import {
  createStampCourseToastMessage,
  type AddExplorationPlaceToCourseResultStatus,
} from "../application/explorationStampCourse";
import {
  applyVisitedPlaceCountsToThemeProgressItems,
  type ExplorationThemePlaceVisitProgressItem,
} from "../application/explorationThemePlaceVisitProgress";
import { useVisitedPlaceStore } from "../application/useVisitedPlaceStore";
import { EXPLORATION_MESSAGES } from "../config/explorationMessages";
import type { Coordinates } from "../domain/explorationGeo";
import { ExplorationDistrictStatusBadge } from "./ExplorationDistrictStatusBadge";
import { ExplorationMap } from "./ExplorationMap";
import { ExplorationPlaceCard } from "./ExplorationPlaceCard";
import { ExplorationThemePlaceCountBadge } from "./ExplorationThemePlaceCountBadge";
import { useExplorationPanel } from "./useExplorationPanel";

export type ExplorationPanelLifecycleProps = {
  open?: boolean;
  onExitComplete?: () => void;
  returnFocus?: () => HTMLElement | null;
  onClose: () => void;
};

export type ExplorationPlacePanelProps = ExplorationPanelLifecycleProps & {
  place: ExplorationPlaceMarkerSelection;
  onOpenCourse?: () => void;
  onAddToCourse?: (place: ExplorationPlaceMarkerSelection) => void;
};

type ExplorationPageProps = {
  mapFooter?: ReactNode;
  renderMapFooter?: (onOpenCourse: () => void) => ReactNode;
  renderCoursePanel?: (props: ExplorationPanelLifecycleProps) => ReactNode;
  renderPlacePanel?: (props: ExplorationPlacePanelProps) => ReactNode;
  renderLinkedPlacesPanel?: (props: ExplorationPanelLifecycleProps) => ReactNode;
  onActivateLinkedPlaces?: (place: ExplorationPlaceMarkerSelection) => boolean;
  linkedPlaceMarkers?: MapMarkerFeatureCollection;
  hasLinkedPlaceReference?: boolean;
  renderMapNotice?: (props: { isCharacterMoving: boolean }) => ReactNode;
  districtId?: number;
  districtName?: string;
  initialCenter?: Coordinates;
  onAddPlaceToCourse?: (
    place: ExplorationPlaceMarkerSelection
  ) => AddExplorationPlaceToCourseResultStatus;
  placeMarkers?: MapMarkerFeatureCollection;
  placeMarkerPresentation?: "treasure" | "image-year";
  themeProgressItems: readonly ExplorationThemePlaceVisitProgressItem[];
  helpEntry?: ReactNode;
  // 앱이 띄운 도움말이 열려 있으면 다른 패널처럼 키보드·조이스틱 이동을 막는다.
  isHelpPanelOpen?: boolean;
  // 테마 배지 오른쪽 자리(도움말 "?"). 구 이름 배지에는 붙이지 않는다.
  renderThemeHelp?: (theme: { id: string; name: string }) => ReactNode;
};

export function ExplorationPage({
  mapFooter,
  renderMapFooter,
  renderCoursePanel,
  renderPlacePanel,
  renderLinkedPlacesPanel,
  onActivateLinkedPlaces,
  linkedPlaceMarkers,
  hasLinkedPlaceReference = false,
  renderMapNotice,
  districtId,
  districtName,
  initialCenter,
  onAddPlaceToCourse,
  placeMarkers = createEmptyMapMarkerFeatureCollection(),
  placeMarkerPresentation,
  themeProgressItems,
  helpEntry,
  isHelpPanelOpen = false,
  renderThemeHelp,
}: ExplorationPageProps): ReactElement {
  const messages = useLocalizedMessages(EXPLORATION_MESSAGES);
  const { showToast } = useAppToast();
  const isMobileViewport = useIsMobileViewport();
  const mapBadgeSize = isMobileViewport ? "sm" : "md";
  const { state: panel, openPanel, closePanel, finishExit } = useExplorationPanel();
  const mapStageRef = useRef<HTMLElement | null>(null);
  const linkedPlacesButtonRef = useRef<HTMLButtonElement | null>(null);
  const [isCharacterMoving, setIsCharacterMoving] = useState(false);
  const content = panel.status === "closed" ? null : panel.content;
  const selectedPlace = content?.type === "place" ? content.place : null;
  const isCoursePanelOpen = content?.type === "course";
  const isPanelOpen = panel.status === "open";
  const isSwitching = panel.status === "closing" && panel.next !== null;
  useEffect(() => {
    if (content?.type === "linked" && isPanelOpen && !hasLinkedPlaceReference) closePanel();
  }, [content?.type, isPanelOpen, hasLinkedPlaceReference, closePanel]);
  useEffect(() => {
    if (panel.status === "closing" && content?.type === "place" && !renderPlacePanel) finishExit();
  }, [panel.status, content?.type, renderPlacePanel, finishExit]);
  const visitedPlaceIds = useVisitedPlaceStore((state) => state.placeIds);
  const visitPlace = useVisitedPlaceStore((state) => state.visitPlace);
  const revealedPlaceIds = useMemo(() => new Set(visitedPlaceIds), [visitedPlaceIds]);

  const selectPlace = useCallback(
    (place: ExplorationPlaceMarkerSelection) => {
      visitPlace(place.id);
      openPanel({ type: "place", place });
    },
    [visitPlace, openPanel]
  );

  const openCoursePanel = () => {
    if (!renderCoursePanel) return;
    openPanel({ type: "course" });
  };
  const returnFocus = () => {
    if (isSwitching) return null;
    const stage = mapStageRef.current;
    if (content?.type === "linked") return linkedPlacesButtonRef.current ?? stage;
    if (isCoursePanelOpen) {
      return stage?.querySelector<HTMLElement>(".exploration-map-footer button") ?? stage;
    }
    return stage?.querySelector<HTMLElement>(".maplibregl-canvas") ?? stage;
  };
  const lifecycle = {
    open: isPanelOpen,
    onClose: closePanel,
    onExitComplete: finishExit,
    returnFocus,
  };

  const displayedPlaceMarkers = useMemo(
    () => createRevealedPlaceMarkers({ placeMarkers, revealedPlaceIds }),
    [placeMarkers, revealedPlaceIds]
  );
  const displayedThemeProgressItems = useMemo(
    () =>
      applyVisitedPlaceCountsToThemeProgressItems({
        placeMarkers,
        themeProgressItems,
        visitedPlaceIds: revealedPlaceIds,
      }),
    [placeMarkers, revealedPlaceIds, themeProgressItems]
  );
  const displayedLinkedPlaceMarkers = useMemo(
    () =>
      linkedPlaceMarkers
        ? createRevealedPlaceMarkers({ placeMarkers: linkedPlaceMarkers, revealedPlaceIds })
        : undefined,
    [linkedPlaceMarkers, revealedPlaceIds]
  );
  const handleAddPlaceToCourse = useCallback(
    (place: ExplorationPlaceMarkerSelection) => {
      if (!onAddPlaceToCourse) {
        return;
      }

      const resultStatus = onAddPlaceToCourse(place);
      showToast(createStampCourseToastMessage(resultStatus, messages.courseToast));
      if (resultStatus === "added" && onActivateLinkedPlaces?.(place) && renderLinkedPlacesPanel) {
        openPanel({ type: "linked" });
      }
    },
    [
      onAddPlaceToCourse,
      showToast,
      messages.courseToast,
      onActivateLinkedPlaces,
      renderLinkedPlacesPanel,
      openPanel,
    ]
  );

  return (
    <main className="exploration-page" aria-label={messages.page.mainLabel}>
      <section
        className="map-stage"
        aria-label={messages.page.mapStageLabel}
        ref={mapStageRef}
        tabIndex={-1}
      >
        <ExplorationMap
          districtId={districtId}
          hasActivePanel={isPanelOpen || isSwitching || isHelpPanelOpen}
          initialCenter={initialCenter}
          onMapMoveRequest={closePanel}
          onCharacterMovingChange={setIsCharacterMoving}
          onPlaceMarkerSelect={selectPlace}
          placeMarkers={displayedPlaceMarkers}
          linkedPlaceMarkers={displayedLinkedPlaceMarkers}
          placeMarkerPresentation={placeMarkerPresentation}
          revealedPlaceIds={revealedPlaceIds}
        />
        <div className="exploration-map-notice-actions">
          {renderMapNotice?.({ isCharacterMoving })}
        </div>
        {hasLinkedPlaceReference && renderLinkedPlacesPanel && (
          <AppBox
            className="exploration-linked-places-launcher"
            display="flex"
            hidden={isPanelOpen || isSwitching}
            bg="bg.surfacePaper"
            borderColor="stroke.weak"
            borderWidth="strokeWidth.surface"
            borderRadius="radius.5"
            boxShadow="shadow.raised"
          >
            <AppButton
              ref={linkedPlacesButtonRef}
              className="exploration-linked-places-button"
              variant="secondary"
              aria-label={messages.page.nearbyButton}
              aria-haspopup="dialog"
              onClick={() => openPanel({ type: "linked" })}
            >
              <span className="exploration-linked-places-icon" aria-hidden="true" />
            </AppButton>
          </AppBox>
        )}
        <ul
          className="exploration-theme-place-count-list"
          aria-label={messages.page.themeCountListLabel}
        >
          {districtName ? (
            <li className="exploration-theme-place-count-item">
              <ExplorationDistrictStatusBadge districtName={districtName} size={mapBadgeSize} />
            </li>
          ) : null}
          {displayedThemeProgressItems.map((item) => (
            <li key={item.id} className="exploration-theme-place-count-item">
              <ExplorationThemePlaceCountBadge
                name={item.name}
                size={mapBadgeSize}
                totalCount={item.totalCount}
                visitedCount={item.visitedCount}
              />
              {renderThemeHelp?.({ id: item.id, name: item.name })}
            </li>
          ))}
        </ul>
        <div className="exploration-help-entry">
          <AppLocaleSwitch />
          {helpEntry}
        </div>
        {(renderMapFooter || mapFooter) && (
          <div
            className="exploration-map-footer"
            hidden={isCoursePanelOpen && (isPanelOpen || isSwitching)}
          >
            {renderMapFooter ? renderMapFooter(openCoursePanel) : mapFooter}
          </div>
        )}
        <Fragment key={content?.instance}>
          {isCoursePanelOpen && renderCoursePanel?.(lifecycle)}
          {content?.type === "linked" && renderLinkedPlacesPanel?.(lifecycle)}
          {selectedPlace &&
            renderPlacePanel?.({
              ...lifecycle,
              place: selectedPlace,
              onAddToCourse: onAddPlaceToCourse ? handleAddPlaceToCourse : undefined,
              onOpenCourse: renderCoursePanel ? openCoursePanel : undefined,
            })}
          {selectedPlace && isPanelOpen && !renderPlacePanel && (
            <div className="exploration-place-card-layer">
              <ExplorationPlaceCard
                onAddToCourse={() => handleAddPlaceToCourse(selectedPlace)}
                place={selectedPlace}
              />
            </div>
          )}
        </Fragment>
      </section>
    </main>
  );
}
