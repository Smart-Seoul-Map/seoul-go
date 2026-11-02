import type { CourseMessages } from "./courseMessages.ko";

// 검수 전 초안. 키·함수 인자는 ko와 같아야 한다(satisfies가 확인).
export const COURSE_MESSAGES_EN = {
  board: {
    listLabel: "Stamp course",
    slot: (order: number, name: string): string => `${order}. ${name}`,
    emptySlot: (order: number): string => `${order}. Empty stamp`,
    reorder: (name: string): string => `Reorder ${name}`,
    reorderDescription: "Drag or use the up and down arrow keys to change the order.",
    remove: (name: string): string => `Remove ${name}`,
  },
  panel: {
    title: "Stamps",
    countLabel: "Stamp count",
    kakao: "Kakao walking directions",
    naver: "Naver walking directions",
    saveImage: "Save image",
    share: "Share link",
    edit: "Edit",
    clearAll: "Clear all",
    done: "Done",
    bodyLabel: "Places in your course",
  },
  summary: {
    count: (count: number, max: number): string => `Stamps ${count}/${max}`,
    open: "View course",
  },
  toast: {
    needTwoPlaces: "Add at least 2 places for walking directions",
    invalidCourse: "Check your course. Directions can't be opened",
    removed: "Place removed from your course",
    undo: "Undo",
    restoreFailed: "Can't restore: already in your course or the course is full",
    clearedAll: "Course cleared",
    imageSaveFailed: "Couldn't save the image",
    imageSaved: "Course image saved",
  },
} as const satisfies CourseMessages;
