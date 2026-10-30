import {
  EXPLORATION_MESSAGES_KO,
  type ExplorationMessages,
} from "../config/explorationMessages.ko";
import type { ExplorationPlaceMarkerSelection } from "./explorationPlaceMarkers";

const STAMP_COURSE_TOAST_DURATION_MS = 2000;

export type AddExplorationPlaceToCourseResultStatus =
  "added" | "duplicate" | "full" | "invalid-place";

export type ExplorationStampCourseToastMessage = {
  durationMs: number;
  message: string;
  status: "error" | "info" | "success";
};

export type ExplorationStampCoursePlaceInput = {
  id: string;
  imageUrl: string;
  name: string;
  position: {
    lat: number;
    lng: number;
  };
  themeId: string;
};

export function createStampCoursePlaceInputFromSelection(
  place: ExplorationPlaceMarkerSelection
): ExplorationStampCoursePlaceInput {
  return {
    id: place.id,
    imageUrl: place.imageUrl,
    name: place.name,
    position: { ...place.position },
    themeId: place.themeId,
  };
}

// 문구는 띄우는 화면의 언어 사전에서 받는다. 주지 않으면 한국어다.
export function createStampCourseToastMessage(
  status: AddExplorationPlaceToCourseResultStatus,
  messages: ExplorationMessages["courseToast"] = EXPLORATION_MESSAGES_KO.courseToast
): ExplorationStampCourseToastMessage {
  if (status === "added") {
    return {
      durationMs: STAMP_COURSE_TOAST_DURATION_MS,
      message: messages.added,
      status: "success",
    };
  }

  if (status === "duplicate") {
    return {
      durationMs: STAMP_COURSE_TOAST_DURATION_MS,
      message: messages.duplicate,
      status: "info",
    };
  }

  if (status === "full") {
    return {
      durationMs: STAMP_COURSE_TOAST_DURATION_MS,
      message: messages.full,
      status: "error",
    };
  }

  return {
    durationMs: STAMP_COURSE_TOAST_DURATION_MS,
    message: messages.invalidPlace,
    status: "error",
  };
}
