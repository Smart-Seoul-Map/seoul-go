import { useEffect, useState } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { useAppToast } from "@shared/ui/toast";

import { stampCourseStore, useStampCourseStore } from "../application/useStampCourseStore";
import { COURSE_MESSAGES } from "../config/courseMessages";

export function useStampCourseEditing(open: boolean, onClose: () => void) {
  const messages = useLocalizedMessages(COURSE_MESSAGES);
  const [isEditing, setIsEditing] = useState(false);
  const removePlace = useStampCourseStore((state) => state.removePlace);
  const restoreRemovedPlace = useStampCourseStore((state) => state.restoreRemovedPlace);
  const clearPlaces = useStampCourseStore((state) => state.clearPlaces);
  const { showToast } = useAppToast();

  useEffect(() => {
    if (!open) setIsEditing(false);
  }, [open]);

  const handleRemovePlace = (placeId: string) => {
    const result = removePlace(placeId);
    if (result.status !== "removed") return;

    showToast({
      message: messages.toast.removed,
      actionLabel: messages.toast.undo,
      onAction: () => {
        const restored = restoreRemovedPlace(result.removedPlace);
        if (restored.status === "skipped") {
          showToast({ message: messages.toast.restoreFailed });
        }
      },
    });
  };

  const handleClearPlaces = () => {
    clearPlaces();
    // Replacing the active toast also removes the previous single-place undo action.
    showToast({ message: messages.toast.clearedAll });
    onClose();
  };

  const handleReorderPlaces = (placeId: string, targetPlaceId: string) => {
    const { places, reorderPlaces } = stampCourseStore.getState();
    reorderPlaces({
      fromIndex: places.findIndex((place) => place.id === placeId),
      toIndex: places.findIndex((place) => place.id === targetPlaceId),
    });
  };

  return {
    isEditing,
    startEditing: () => setIsEditing(true),
    finishEditing: () => setIsEditing(false),
    handleRemovePlace,
    handleClearPlaces,
    handleReorderPlaces,
  };
}
