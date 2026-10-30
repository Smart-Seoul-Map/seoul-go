import { useState, type ReactElement } from "react";

import { track } from "@shared/lib/analytics/analytics";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppButton, AppTextButton } from "@shared/ui/button";
import { useAppToast } from "@shared/ui/toast";
import {
  AppResponsivePanel,
  FLOATING_PANEL_SIDE_OPTIONS,
  FLOATING_PANEL_SHEET_OPTIONS,
  type AppResponsivePanelContentProps,
  type PanelSnapPoint,
} from "@shared/ui/responsive-panel";

import { useStampCourseStore } from "../application/useStampCourseStore";
import { COURSE_MESSAGES } from "../config/courseMessages";
import { MAX_STAMP_COURSE_PLACES } from "../domain/stampCourse";
import { createKakaoWalkRouteUrl } from "../domain/stampCourseKakaoWalkUrl";
import { StampCourseBoard } from "./StampCourseBoard";
import { useStampCourseEditing } from "./useStampCourseEditing";
import { useStampCourseImageDownload } from "./useStampCourseImageDownload";
import "./stamp-course-panel.css";

const COURSE_COMPACT_SNAP_POINT = FLOATING_PANEL_SHEET_OPTIONS.snapPoints[0];
const COURSE_EXPANDED_SNAP_POINT = FLOATING_PANEL_SHEET_OPTIONS.snapPoints[1];

type StampCoursePanelProps = Pick<
  AppResponsivePanelContentProps,
  "onExitComplete" | "returnFocus"
> & {
  open?: boolean;
  onClose: () => void;
};

type StampCourseFooterProps = {
  isEmpty: boolean;
  isEditing: boolean;
  canDownloadCourseImage: boolean;
  hasEnoughPlacesForWalkRoute: boolean;
  onKakaoWalk: () => void;
  onDownloadCourseImage: () => void;
};

function StampCourseFooter({
  isEmpty,
  isEditing,
  canDownloadCourseImage,
  hasEnoughPlacesForWalkRoute,
  onKakaoWalk,
  onDownloadCourseImage,
}: StampCourseFooterProps): ReactElement {
  const messages = useLocalizedMessages(COURSE_MESSAGES);

  return (
    <AppResponsivePanel.Footer className="StampCourseFooter">
      <AppButton
        className="StampCourseAction"
        data-action="kakao"
        disabled={!hasEnoughPlacesForWalkRoute || isEditing}
        onClick={onKakaoWalk}
        aria-label={messages.panel.kakao}
        title={messages.panel.kakao}
      >
        <span className="StampCourseActionIcon" data-icon="external" aria-hidden="true" />
      </AppButton>
      <AppButton
        className="StampCourseAction"
        data-action="naver"
        disabled={isEmpty || isEditing}
        onClick={() => track({ name: "course_unavailable_action_press", action: "naver" })}
        aria-label={messages.panel.naver}
        title={messages.panel.naver}
        aria-disabled="true"
      >
        <span className="StampCourseActionIcon" data-icon="external" aria-hidden="true" />
      </AppButton>
      <AppButton
        className="StampCourseAction"
        data-action="save"
        disabled={isEmpty || isEditing || !canDownloadCourseImage}
        onClick={onDownloadCourseImage}
        aria-label={messages.panel.saveImage}
      >
        <span className="StampCourseActionIcon" data-icon="download" aria-hidden="true" />
        <span>{messages.panel.saveImage}</span>
      </AppButton>
      <AppButton
        className="StampCourseAction"
        data-action="share"
        disabled={isEmpty || isEditing}
        onClick={() => track({ name: "course_unavailable_action_press", action: "share" })}
        aria-label={messages.panel.share}
        aria-disabled="true"
      >
        <span className="StampCourseActionIcon" data-icon="link" aria-hidden="true" />
        <span>{messages.panel.share}</span>
      </AppButton>
    </AppResponsivePanel.Footer>
  );
}

export function StampCoursePanel({
  onClose,
  open = true,
  onExitComplete,
  returnFocus,
}: StampCoursePanelProps): ReactElement {
  const messages = useLocalizedMessages(COURSE_MESSAGES);
  const places = useStampCourseStore((state) => state.places);
  const { showToast } = useAppToast();
  const editing = useStampCourseEditing(open, onClose);
  const imageDownload = useStampCourseImageDownload();
  const [activeSnapPoint, setActiveSnapPoint] = useState<PanelSnapPoint | null>(() =>
    places.length <= 2 ? COURSE_COMPACT_SNAP_POINT : COURSE_EXPANDED_SNAP_POINT
  );

  const handleKakaoWalk = () => {
    const result = createKakaoWalkRouteUrl(places);
    if (result.status === "not-enough-places") {
      showToast({ message: messages.toast.needTwoPlaces });
      return;
    }
    if (result.status !== "created") {
      showToast({ message: messages.toast.invalidCourse });
      return;
    }
    window.open(result.url, "_blank", "noopener,noreferrer");
  };

  return (
    <AppResponsivePanel.Root
      open={open}
      modal={false}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      sidePanelRootProps={FLOATING_PANEL_SIDE_OPTIONS}
      bottomSheetRootProps={{
        ...FLOATING_PANEL_SHEET_OPTIONS,
        activeSnapPoint,
        setActiveSnapPoint,
      }}
    >
      <AppResponsivePanel.Content
        title={messages.panel.title}
        onExitComplete={onExitComplete}
        returnFocus={returnFocus}
        headerClassName="StampCourseHeader"
        headerTrailing={
          <>
            <span
              className="StampCourseCount"
              aria-label={messages.panel.countLabel}
              aria-live="polite"
            >
              {places.length}/{MAX_STAMP_COURSE_PLACES}
            </span>
            <div className="StampCourseHeaderActions">
              <AppTextButton
                size="sm"
                variant={editing.isEditing ? "danger" : "neutral"}
                disabled={places.length === 0}
                onClick={editing.isEditing ? editing.handleClearPlaces : editing.startEditing}
              >
                {editing.isEditing ? messages.panel.clearAll : messages.panel.edit}
              </AppTextButton>
              {editing.isEditing && (
                <AppTextButton size="sm" variant="neutral" onClick={editing.finishEditing}>
                  {messages.panel.done}
                </AppTextButton>
              )}
              <AppResponsivePanel.CloseButton iconOnly />
            </div>
          </>
        }
        showCloseButton={false}
        showHandle
        className="StampCoursePanel"
        width="var(--sg-detail-width)"
      >
        <AppResponsivePanel.Body className="StampCourseBody" aria-label={messages.panel.bodyLabel}>
          <div className="StampCourseBoardFrame" ref={imageDownload.captureTargetRef}>
            <StampCourseBoard
              places={places}
              isEditing={open && editing.isEditing}
              onRemove={editing.handleRemovePlace}
              onReorder={editing.handleReorderPlaces}
            />
          </div>
        </AppResponsivePanel.Body>
        <StampCourseFooter
          isEmpty={places.length === 0}
          isEditing={editing.isEditing}
          canDownloadCourseImage={imageDownload.canDownloadCourseImage}
          hasEnoughPlacesForWalkRoute={places.length >= 2}
          onKakaoWalk={handleKakaoWalk}
          onDownloadCourseImage={imageDownload.handleDownloadCourseImage}
        />
      </AppResponsivePanel.Content>
    </AppResponsivePanel.Root>
  );
}
