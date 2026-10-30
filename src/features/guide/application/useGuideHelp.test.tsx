import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { normalizeGuideText } from "../domain/guideKeywordSearch";
import { useGuideHelp } from "./useGuideHelp";

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));
vi.mock("@shared/lib/analytics/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@shared/lib/analytics/analytics")>()),
  track: trackMock,
}));

// 원문이 어디에 남는지 찾기 쉽게 주제와 관계없는 표시 글자를 붙였다.
const KNOWN_QUESTION = "서울에디션이 뭐야 비밀문장Q7";
const UNKNOWN_QUESTION = "오늘 점심 뭐 먹지 비밀문장Z9";

afterEach(() => {
  cleanup();
  trackMock.mockClear();
  vi.restoreAllMocks();
});

describe("useGuideHelp", () => {
  test("입력 문장으로 답을 찾으면 열고 guide_topic_shown을 keyword 경로로 한 번 남긴다", () => {
    const { result } = renderHook(() => useGuideHelp());

    act(() => result.current.show({ kind: "question", question: KNOWN_QUESTION }));

    expect(result.current.isOpen).toBe(true);
    expect(result.current.view).toMatchObject({
      kind: "answer",
      topicId: "concept.seoulEdition25",
    });
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_shown",
      topicId: "concept.seoulEdition25",
      via: "keyword",
    });
  });

  test("맞는 주제가 없으면 모름 안내를 열고 guide_topic_other를 한 번 남긴다", () => {
    const { result } = renderHook(() => useGuideHelp());

    act(() => result.current.show({ kind: "question", question: UNKNOWN_QUESTION }));

    expect(result.current.isOpen).toBe(true);
    expect(result.current.view).toEqual({ kind: "unknown" });
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_other",
      via: "keyword",
    });
  });

  test("남긴 이벤트와 남은 상태 어디에도 입력 문장 원문이 없다", () => {
    const { result } = renderHook(() => useGuideHelp());

    act(() => result.current.show({ kind: "question", question: KNOWN_QUESTION }));
    const stateAfterKnownQuestion = JSON.stringify(result.current);
    act(() => result.current.show({ kind: "question", question: UNKNOWN_QUESTION }));
    const recorded = JSON.stringify([
      trackMock.mock.calls,
      stateAfterKnownQuestion,
      result.current,
    ]);

    expect(trackMock).toHaveBeenCalledTimes(2);
    for (const question of [KNOWN_QUESTION, UNKNOWN_QUESTION]) {
      expect(recorded).not.toContain(question);
      expect(recorded).not.toContain(normalizeGuideText(question));
    }
    expect(recorded).not.toContain("비밀문장");
  });

  test("입력 문장을 브라우저 저장소에 남기지 않는다", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const { result } = renderHook(() => useGuideHelp());

    act(() => result.current.show({ kind: "question", question: KNOWN_QUESTION }));
    act(() => result.current.show({ kind: "question", question: UNKNOWN_QUESTION }));
    act(() => result.current.close());

    expect(setItem).not.toHaveBeenCalled();
  });

  test("'?'로 주제를 열면 questionMark 경로로 남긴다", () => {
    const { result } = renderHook(() => useGuideHelp());

    act(() =>
      result.current.show({
        kind: "topic",
        topicId: "concept.seoulEdition25",
        via: "questionMark",
      })
    );

    expect(result.current.isOpen).toBe(true);
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_shown",
      topicId: "concept.seoulEdition25",
      via: "questionMark",
    });
  });

  test("처음 화면·전체 보기로 열 때는 이벤트를 남기지 않는다", () => {
    const { result } = renderHook(() => useGuideHelp());

    act(() => result.current.show({ kind: "home" }));
    expect(result.current).toMatchObject({ isOpen: true, view: { kind: "home" } });
    act(() => result.current.show({ kind: "all" }));
    expect(result.current).toMatchObject({ isOpen: true, view: { kind: "all" } });

    expect(trackMock).not.toHaveBeenCalled();
  });

  test("닫아도 보던 화면은 남긴다", () => {
    const { result } = renderHook(() => useGuideHelp());

    act(() => result.current.show({ kind: "topic", topicId: "usage.stamps", via: "chip" }));
    const openedView = result.current.view;
    act(() => result.current.close());

    expect(result.current.isOpen).toBe(false);
    expect(result.current.view).toBe(openedView);
  });
});
