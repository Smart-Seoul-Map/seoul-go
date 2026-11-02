import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { GUIDE_AI_SESSION_TIMEOUT_MS, GUIDE_AI_TIMEOUT_MS } from "../config/guideAiConfig";
import { normalizeGuideText } from "../domain/guideKeywordSearch";
import {
  DESKTOP_CHROME_USER_AGENT_DATA,
  createFakeLanguageModel,
  flushPromises,
  stubUserAgentData,
  type FakeLanguageModelOptions,
} from "../testing/fakeLanguageModel";
import { createGuideAiController, type GuideAiController } from "./guideAiController";
import { resolveGuideQuestion } from "./guideHelpView";
import { useGuideHelp } from "./useGuideHelp";

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));
vi.mock("@shared/lib/analytics/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@shared/lib/analytics/analytics")>()),
  track: trackMock,
}));

// 원문이 어디에 남는지 찾기 쉽게 주제와 관계없는 표시 글자를 붙였다.
const KNOWN_QUESTION = "서울에디션이 뭐야 비밀문장Q7";
const UNKNOWN_QUESTION = "오늘 점심 뭐 먹지 비밀문장Z9";
const DART_BLOCKED_QUESTION = "다트가 안 돼";
// 검색어 찾기로는 못 찾는 질문(후속 2 사용자 확인 문장). AI는 야경명소 주제를 고른다고 가정한다.
const NIGHT_VIEW_QUESTION = "밤에 가면 예쁜 곳 표시는 뭐야?";
const NIGHT_VIEW_TOPIC_ID = "theme.1741228380725";
// 검색어 '도장'에 걸리는 질문.
const STAMP_QUESTION = "방문 인증 도장은 몇 개까지 받아 비밀문장K1";
// 질문 하나의 결과 기록. prepare()가 남기는 availability·session-ready·session-error는 세지 않는다.
const QUESTION_RESULT_KINDS = [
  "keyword-first",
  "skipped",
  "aborted",
  "timeout",
  "error",
  "topic",
  "other",
  "invalid",
];
const NEVER_ANSWERS = (): Promise<string> => new Promise<string>(() => {});

// 테스트마다 새 컨트롤러를 넣는다. 페이지에 하나인 guideAiController는 테스트 사이에 상태가 이어진다.
function renderGuideHelp(aiController: GuideAiController = createGuideAiController()) {
  return renderHook(() => useGuideHelp({ aiController }));
}

// 패널을 열기 전에 AI 준비를 끝내 둔다(구독자가 없을 때라 act 밖이어도 된다).
async function createReadyAiController(options: FakeLanguageModelOptions) {
  const fake = createFakeLanguageModel(options);
  vi.stubGlobal("LanguageModel", fake.api);
  const aiController = createGuideAiController();
  aiController.prepare();
  await flushPromises();
  expect(aiController.getStatus()).toEqual({ kind: "ready" });
  trackMock.mockClear(); // 준비 때 남은 guide_ai_status는 빼고 질문 뒤 이벤트만 본다

  return { fake, aiController };
}

function getTopicShownEvents(): unknown[] {
  return trackMock.mock.calls
    .map(([event]: unknown[]) => event)
    .filter((event) => (event as { name?: string }).name === "guide_topic_shown");
}

function readLocalStorageValues(): string[] {
  return Array.from({ length: localStorage.length }, (_, index) => {
    const key = localStorage.key(index) ?? "";
    return `${key}=${localStorage.getItem(key) ?? ""}`;
  });
}

afterEach(() => {
  cleanup();
  trackMock.mockClear();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  stubUserAgentData(undefined);
  localStorage.clear();
});

describe("useGuideHelp", () => {
  // AI가 꺼진 동작을 확인한다. 로컬 .env의 VITE_GUIDE_AI_ENABLED가 결과를 바꾸지 않게 꺼짐을 명시한다.
  beforeEach(() => {
    vi.stubEnv("VITE_GUIDE_AI_ENABLED", "false");
  });

  test("입력 문장으로 답을 찾으면 열고 guide_topic_shown을 keyword 경로로 한 번 남긴다", () => {
    const { result } = renderGuideHelp();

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
    const { result } = renderGuideHelp();

    act(() => result.current.show({ kind: "question", question: UNKNOWN_QUESTION }));

    expect(result.current.isOpen).toBe(true);
    expect(result.current.view).toEqual({ kind: "unknown" });
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_other",
      via: "keyword",
    });
  });

  test("남긴 이벤트와 남은 상태 어디에도 입력 문장 원문이 없다", () => {
    const { result } = renderGuideHelp();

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
    const { result } = renderGuideHelp();

    act(() => result.current.show({ kind: "question", question: KNOWN_QUESTION }));
    act(() => result.current.show({ kind: "question", question: UNKNOWN_QUESTION }));
    act(() => result.current.close());

    expect(setItem).not.toHaveBeenCalled();
  });

  test("'?'로 주제를 열면 questionMark 경로로 남긴다", () => {
    const { result } = renderGuideHelp();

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
    const { result } = renderGuideHelp();

    act(() => result.current.show({ kind: "home" }));
    expect(result.current).toMatchObject({ isOpen: true, view: { kind: "home" } });
    act(() => result.current.show({ kind: "all" }));
    expect(result.current).toMatchObject({ isOpen: true, view: { kind: "all" } });

    expect(trackMock).not.toHaveBeenCalled();
  });

  test("닫아도 보던 화면은 남긴다", () => {
    const { result } = renderGuideHelp();

    act(() => result.current.show({ kind: "topic", topicId: "usage.stamps", via: "chip" }));
    const openedView = result.current.view;
    act(() => result.current.close());

    expect(result.current.isOpen).toBe(false);
    expect(result.current.view).toBe(openedView);
  });

  test("AI가 꺼져 있으면 LanguageModel이 있어도 부르지 않고 바로 검색어 찾기로 답한다", () => {
    stubUserAgentData(DESKTOP_CHROME_USER_AGENT_DATA);
    const fake = createFakeLanguageModel({ respond: () => '{"topic":"usage.stamps"}' });
    vi.stubGlobal("LanguageModel", fake.api);
    const { result } = renderGuideHelp();

    act(() => result.current.show({ kind: "question", question: DART_BLOCKED_QUESTION }));

    expect(result.current.view).toMatchObject({
      kind: "answer",
      topicId: "usage.dartBlocked",
      via: "keyword",
    });
    expect(fake.availabilityCalls).toHaveLength(0);
    expect(fake.createCalls).toHaveLength(0);
    expect(result.current.ai.status).toEqual({ kind: "off" });
  });
});

describe("useGuideHelp AI 주제 찾기(REQ-F-010)", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_GUIDE_AI_ENABLED", "true");
    stubUserAgentData(DESKTOP_CHROME_USER_AGENT_DATA);
  });

  test("검색어로 못 찾는 질문을 보내면 패널을 열 때 AI를 준비하고, 찾는 중을 거쳐 AI가 고른 답을 ai 경로로 남긴다", async () => {
    expect(resolveGuideQuestion(NIGHT_VIEW_QUESTION)).toEqual({ kind: "unknown" }); // 전제
    const fake = createFakeLanguageModel({ respond: () => `{"topic":"${NIGHT_VIEW_TOPIC_ID}"}` });
    vi.stubGlobal("LanguageModel", fake.api);
    const { result } = renderGuideHelp();

    act(() => result.current.show({ kind: "question", question: NIGHT_VIEW_QUESTION }));
    expect(fake.availabilityCalls).toHaveLength(1);
    expect(result.current).toMatchObject({ isOpen: true, view: { kind: "finding" } });

    await act(flushPromises);

    expect(result.current.view).toEqual({
      kind: "answer",
      topicId: NIGHT_VIEW_TOPIC_ID,
      via: "ai",
      alternativeTopicIds: [],
    });
    expect(result.current.ai.status).toEqual({ kind: "ready" });
    expect(getTopicShownEvents()).toEqual([
      { name: "guide_topic_shown", topicId: NIGHT_VIEW_TOPIC_ID, via: "ai" },
    ]);
  });

  // 후속 2 D2: 준비 중(checking·preparing)에 온 질문은 검색어 찾기를 먼저 본다.
  test.each([
    ["확인 중", "checking", false],
    ["기본 세션 준비 중", "preparing", true],
  ])(
    "%s에 검색어로 찾히는 질문은 AI를 기다리지 않고 바로 keyword 답을 보여 주고 keyword-first 한 줄만 남긴다",
    async (_name, status, isPreparedBeforeAsk) => {
      vi.stubEnv("DEV", true); // 개발 콘솔 기록은 개발 빌드에서만 남긴다
      const consoleInfo = vi.spyOn(console, "info").mockImplementation(() => {});
      const fake = createFakeLanguageModel({
        holdCreate: true,
        respond: () => '{"topic":"usage.course"}',
      });
      vi.stubGlobal("LanguageModel", fake.api);
      const aiController = createGuideAiController();
      if (isPreparedBeforeAsk) {
        aiController.prepare(); // 입구 입력칸 포커스(D1)
        await flushPromises();
      }
      const { result } = renderGuideHelp(aiController);

      act(() => result.current.show({ kind: "question", question: STAMP_QUESTION }));
      const keywordView = result.current.view;
      await act(flushPromises); // 뒤에서 끝나는 AI 준비가 화면을 바꾸지 않는다

      expect(keywordView).toMatchObject({
        kind: "answer",
        topicId: "usage.stamps",
        via: "keyword",
      });
      expect(result.current.view).toBe(keywordView);
      expect(fake.prompts).toHaveLength(0);
      expect(getTopicShownEvents()).toEqual([
        { name: "guide_topic_shown", topicId: "usage.stamps", via: "keyword" },
      ]);
      const logs: unknown[][] = consoleInfo.mock.calls;
      expect(logs.filter(([, kind]) => QUESTION_RESULT_KINDS.includes(String(kind)))).toEqual([
        ["[guide-ai]", "keyword-first", { topicId: "usage.stamps", status }],
      ]);
      expect(JSON.stringify(logs)).not.toContain("비밀문장K1");
    }
  );

  test("기본 세션 준비 중에 검색어로 못 찾는 질문은 5초가 지나도 찾는 중으로 세션을 기다렸다가 AI가 고른 답을 보여 준다", async () => {
    const fake = createFakeLanguageModel({
      holdCreate: true,
      respond: () => `{"topic":"${NIGHT_VIEW_TOPIC_ID}"}`,
    });
    vi.stubGlobal("LanguageModel", fake.api);
    const aiController = createGuideAiController();
    aiController.prepare(); // 입구 입력칸 포커스(D1)
    await flushPromises();
    expect(aiController.getStatus()).toEqual({ kind: "preparing" });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { result } = renderGuideHelp(aiController);

    act(() => result.current.show({ kind: "question", question: NIGHT_VIEW_QUESTION }));
    await act(() => vi.advanceTimersByTimeAsync(GUIDE_AI_TIMEOUT_MS));
    expect(result.current.view).toEqual({ kind: "finding" });
    expect(fake.prompts).toHaveLength(0);

    await act(async () => {
      fake.finishCreate();
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(result.current.view).toEqual({
      kind: "answer",
      topicId: NIGHT_VIEW_TOPIC_ID,
      via: "ai",
      alternativeTopicIds: [],
    });
    expect(fake.prompts).toHaveLength(1);
    expect(getTopicShownEvents()).toEqual([
      { name: "guide_topic_shown", topicId: NIGHT_VIEW_TOPIC_ID, via: "ai" },
    ]);
  });

  // 리뷰 M1: 최악 경로. 세션을 15초 기다려도 준비되지 않으면 검색어 찾기로 돌아가 모름 안내까지 간다.
  test("기본 세션 준비 중에 검색어로 못 찾는 질문은 15초 안에 세션이 준비되지 않으면 모름 안내와 guide_topic_other를 한 번 남긴다", async () => {
    const fake = createFakeLanguageModel({ holdCreate: true });
    vi.stubGlobal("LanguageModel", fake.api);
    const aiController = createGuideAiController();
    aiController.prepare(); // 입구 입력칸 포커스(D1)
    await flushPromises();
    expect(aiController.getStatus()).toEqual({ kind: "preparing" });
    trackMock.mockClear(); // 준비 때 남은 guide_ai_status는 빼고 질문 뒤 이벤트만 본다
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { result } = renderGuideHelp(aiController);

    act(() => result.current.show({ kind: "question", question: NIGHT_VIEW_QUESTION }));
    await act(() => vi.advanceTimersByTimeAsync(GUIDE_AI_SESSION_TIMEOUT_MS - 1_000));
    expect(result.current.view).toEqual({ kind: "finding" });
    await act(() => vi.advanceTimersByTimeAsync(1_000));

    expect(result.current.view).toEqual({ kind: "unknown" });
    expect(fake.prompts).toHaveLength(0);
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_other",
      via: "keyword",
    });
  });

  test("AI가 목록 밖 id를 고르면 검색어 찾기 결과를 keyword 경로로 보여 준다", async () => {
    const { aiController } = await createReadyAiController({
      respond: () => '{"topic":"usage.unknown"}',
    });
    const { result } = renderGuideHelp(aiController);

    act(() => result.current.show({ kind: "question", question: DART_BLOCKED_QUESTION }));
    await act(flushPromises);

    expect(result.current.view).toMatchObject({
      kind: "answer",
      topicId: "usage.dartBlocked",
      via: "keyword",
    });
    expect(getTopicShownEvents()).toEqual([
      { name: "guide_topic_shown", topicId: "usage.dartBlocked", via: "keyword" },
    ]);
  });

  test("AI가 other를 고르고 검색어로도 못 찾으면 모름 안내와 guide_topic_other를 남긴다", async () => {
    const { aiController } = await createReadyAiController({
      respond: () => '{"topic":"other"}',
    });
    const { result } = renderGuideHelp(aiController);

    act(() => result.current.show({ kind: "question", question: "오늘 점심 뭐 먹지" }));
    await act(flushPromises);

    expect(result.current.view).toEqual({ kind: "unknown" });
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_other",
      via: "keyword",
    });
  });

  test("AI 답이 5초를 넘으면 검색어 찾기 결과를 보여 주고 clone은 destroy된다", async () => {
    const { fake, aiController } = await createReadyAiController({ respond: NEVER_ANSWERS });
    // act가 쓰는 setImmediate는 그대로 두고 시간 초과 타이머만 가짜로 돌린다.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { result } = renderGuideHelp(aiController);

    act(() => result.current.show({ kind: "question", question: DART_BLOCKED_QUESTION }));
    expect(result.current.view).toEqual({ kind: "finding" });
    await act(() => vi.advanceTimersByTimeAsync(GUIDE_AI_TIMEOUT_MS));

    expect(result.current.view).toMatchObject({
      kind: "answer",
      topicId: "usage.dartBlocked",
      via: "keyword",
    });
    expect(fake.clones()).toHaveLength(1);
    expect(fake.clones()[0].isDestroyed).toBe(true);
  });

  test("찾는 중에 칩을 누르면 칩 답이 남고, 늦게 끝난 질문은 화면·이벤트를 바꾸지 않는다", async () => {
    const { fake, aiController } = await createReadyAiController({ respond: NEVER_ANSWERS });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { result } = renderGuideHelp(aiController);

    act(() => result.current.show({ kind: "question", question: DART_BLOCKED_QUESTION }));
    await act(() => vi.advanceTimersByTimeAsync(0)); // clone을 만들고 prompt()를 기다리는 중
    act(() => result.current.show({ kind: "topic", topicId: "usage.stamps", via: "chip" }));
    const chipView = result.current.view;
    const trackCountAfterChip = trackMock.mock.calls.length;

    await act(() => vi.advanceTimersByTimeAsync(GUIDE_AI_TIMEOUT_MS));

    expect(chipView).toMatchObject({ kind: "answer", topicId: "usage.stamps", via: "chip" });
    expect(result.current.view).toBe(chipView);
    expect(trackMock).toHaveBeenCalledTimes(trackCountAfterChip);
    expect(fake.clones()).toHaveLength(1);
    expect(fake.clones()[0].isDestroyed).toBe(true);
  });

  test("찾는 중에 닫으면 나중에 답이 와도 패널을 다시 열지 않는다", async () => {
    let answer: (raw: string) => void = () => {};
    const { fake, aiController } = await createReadyAiController({
      respond: () =>
        new Promise<string>((resolve) => {
          answer = resolve;
        }),
    });
    const { result } = renderGuideHelp(aiController);

    act(() => result.current.show({ kind: "question", question: DART_BLOCKED_QUESTION }));
    await act(flushPromises);
    expect(fake.prompts).toHaveLength(1); // 모델이 답을 만드는 중
    act(() => result.current.close());
    answer('{"topic":"usage.stamps"}');
    await act(flushPromises);

    expect(result.current.isOpen).toBe(false);
    expect(getTopicShownEvents()).toEqual([]);
  });

  test("입력 원문은 기기 안 모델에만 넘기고 이벤트·저장소에는 남기지 않는다", async () => {
    const question = "스탬프 모으는 법 비밀문장Q7";
    const { fake, aiController } = await createReadyAiController({
      respond: () => '{"topic":"usage.stamps"}',
    });
    const { result } = renderGuideHelp(aiController);

    act(() => result.current.show({ kind: "question", question }));
    await act(flushPromises);

    expect(result.current.view).toMatchObject({ kind: "answer", via: "ai" });
    expect(fake.prompts[0].input).toContain("비밀문장Q7");
    expect(JSON.stringify(trackMock.mock.calls)).not.toContain("비밀문장Q7");
    expect(JSON.stringify(result.current)).not.toContain("비밀문장Q7");
    expect(readLocalStorageValues().join("\n")).not.toContain("비밀문장Q7");
  });

  test("syncSituation으로 받은 화면·모은 번호 수를 질문과 함께 넘긴다", async () => {
    const { fake, aiController } = await createReadyAiController({
      respond: () => '{"topic":"usage.getNumbers"}',
    });
    const { result } = renderGuideHelp(aiController);

    act(() =>
      result.current.syncSituation({
        screen: "intro",
        collectedNumberCount: 3,
        isDartBlockedRecently: false,
      })
    );
    act(() => result.current.show({ kind: "question", question: "번호 더 받고 싶어" }));
    await act(flushPromises);

    expect(fake.prompts[0].input).toContain("Collected numbers: 3");
  });
});
