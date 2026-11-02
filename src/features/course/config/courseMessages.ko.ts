import type { MessagesOf } from "@shared/lib/i18n/localizedMessages";

export const COURSE_MESSAGES_KO = {
  board: {
    listLabel: "스탬프 코스",
    slot: (order: number, name: string): string => `${order}번 ${name}`,
    emptySlot: (order: number): string => `${order}번 빈 스탬프`,
    reorder: (name: string): string => `${name} 순서 변경`,
    reorderDescription: "드래그하거나 위아래 방향키로 순서를 변경합니다.",
    remove: (name: string): string => `${name} 삭제`,
  },
  panel: {
    title: "스탬프",
    countLabel: "스탬프 개수",
    kakao: "카카오 도보길찾기",
    naver: "네이버 도보길찾기",
    saveImage: "이미지 저장",
    share: "링크 공유",
    edit: "편집",
    clearAll: "전체 삭제",
    done: "완료",
    bodyLabel: "담긴 장소 목록",
  },
  summary: {
    count: (count: number, max: number): string => `스탬프 ${count}/${max}`,
    open: "코스 보기",
  },
  toast: {
    needTwoPlaces: "도보길찾기는 장소를 2개 이상 담아주세요",
    invalidCourse: "코스 정보를 확인해 주세요. 길찾기를 열 수 없어요",
    removed: "코스에서 장소를 삭제했어요",
    undo: "실행 취소",
    restoreFailed: "이미 담긴 장소이거나 코스가 가득 차 복구할 수 없어요",
    clearedAll: "코스를 모두 삭제했어요",
    imageSaveFailed: "이미지를 저장하지 못했어요",
    imageSaved: "코스 이미지를 저장했어요",
  },
} as const;

export type CourseMessages = MessagesOf<typeof COURSE_MESSAGES_KO>;
