import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppBadge } from "@shared/ui/badge";
import { AppButton } from "@shared/ui/button";

import stampSealEmptyImage from "../../../assets/course/stamp-seal-empty.png";
import { COURSE_MESSAGES } from "../config/courseMessages";
import type { SavedStampCoursePlace } from "../domain/stampCourse";
import { createStampCourseSlots } from "../domain/stampCourseSlots";
import { resolveStampCourseImageUrl } from "../domain/stampCourseImageUrl";
import { useStampCourseDrag } from "./useStampCourseDrag";

type StampCourseBoardProps = {
  places: readonly SavedStampCoursePlace[];
  isEditing: boolean;
  onRemove: (placeId: string) => void;
  onReorder: (placeId: string, targetPlaceId: string) => void;
};

function StampCourseSealContent({
  imageUrl,
  isFilled,
}: {
  imageUrl?: string;
  isFilled: boolean;
}): ReactElement {
  const [failedUrl, setFailedUrl] = useState<string>();
  const sourceUrl = imageUrl ? resolveStampCourseImageUrl(imageUrl) : "";

  if (sourceUrl && sourceUrl !== failedUrl) {
    return (
      <img
        className="StampCourseSealImage"
        src={sourceUrl}
        alt=""
        draggable={false}
        onError={() => setFailedUrl(sourceUrl)}
      />
    );
  }

  if (isFilled) {
    return (
      <img
        className="StampCourseSealImage"
        src="/images/seoul-characters/hachi.png"
        alt=""
        draggable={false}
      />
    );
  }

  return (
    <img className="StampCourseSealImage" src={stampSealEmptyImage} alt="" draggable={false} />
  );
}

export function StampCourseBoard({
  places,
  isEditing,
  onRemove,
  onReorder,
}: StampCourseBoardProps): ReactElement {
  const messages = useLocalizedMessages(COURSE_MESSAGES);
  const drag = useStampCourseDrag(isEditing, onReorder);
  const slots = createStampCourseSlots(places);
  const pendingFocusIndex = useRef<number | null>(null);
  const { boardRef } = drag;

  useLayoutEffect(() => {
    const index = pendingFocusIndex.current;
    if (index === null) return;
    pendingFocusIndex.current = null;
    const handles = boardRef.current?.querySelectorAll<HTMLButtonElement>(".StampCourseDragHandle");
    const nextHandle = handles?.[Math.min(index, handles.length - 1)];
    const target = nextHandle ?? boardRef.current?.closest<HTMLElement>(".StampCourseBody");
    target?.focus();
  }, [places, boardRef]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    const target = places[index + delta];
    if (target) onReorder(places[index].id, target.id);
  };

  return (
    <ol
      ref={drag.boardRef}
      className="StampCourseBoard"
      aria-label={messages.board.listLabel}
      onPointerMove={drag.handlePointerMove}
      onPointerUp={drag.handlePointerEnd}
      onPointerCancel={drag.handlePointerEnd}
      onLostPointerCapture={drag.handlePointerEnd}
    >
      {slots.map((slot) => (
        <li
          key={slot.place?.id ?? `empty-${slot.index}`}
          className="StampCourseSlot"
          data-filled={slot.status === "filled"}
          data-course-place-id={slot.place?.id}
          data-dragging={!!slot.place && drag.draggingId === slot.place.id}
          data-drop-target={
            !!slot.place &&
            drag.draggingId !== null &&
            drag.targetId === slot.place.id &&
            drag.draggingId !== slot.place.id
          }
          aria-label={
            slot.place
              ? messages.board.slot(slot.index + 1, slot.place.name)
              : messages.board.emptySlot(slot.index + 1)
          }
        >
          <div className="StampCourseSealWrapper">
            {isEditing && slot.place ? (
              <>
                <AppButton
                  className="StampCourseSeal StampCourseDragHandle"
                  aria-label={messages.board.reorder(slot.place.name)}
                  aria-description={messages.board.reorderDescription}
                  aria-keyshortcuts="ArrowUp ArrowDown"
                  title={messages.board.reorder(slot.place.name)}
                  onPointerDown={(event) => drag.handlePointerDown(event, slot.place.id)}
                  onKeyDown={(event) => handleKeyDown(event, slot.index)}
                >
                  <StampCourseSealContent imageUrl={slot.place.imageUrl} isFilled />
                </AppButton>
                <AppButton
                  className="StampCourseRemoveButton"
                  variant="ghost"
                  size="xs"
                  aria-label={messages.board.remove(slot.place.name)}
                  title={messages.board.remove(slot.place.name)}
                  onClick={() => {
                    pendingFocusIndex.current = slot.index;
                    onRemove(slot.place.id);
                  }}
                >
                  <span className="StampCourseRemoveIcon" aria-hidden="true" />
                </AppButton>
              </>
            ) : (
              <span className="StampCourseSeal" aria-hidden="true">
                <StampCourseSealContent imageUrl={slot.place?.imageUrl} isFilled={!!slot.place} />
              </span>
            )}
          </div>
          {slot.place ? (
            <span className="StampCoursePlaceName" title={slot.place.name}>
              <AppBadge size="xs" variant="outline" width="fill" textPolicy="twoLines">
                {slot.place.name}
              </AppBadge>
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
