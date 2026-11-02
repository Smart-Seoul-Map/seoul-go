import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from "vitest";

import {
  GUIDE_AI_CORE_OPTIONS,
  GUIDE_AI_SESSION_TIMEOUT_MS,
  GUIDE_AI_TIMEOUT_MS,
} from "../config/guideAiConfig";
import { GUIDE_TOPICS, GUIDE_TOPIC_IDS } from "../config/guideTopics";
import {
  GUIDE_AI_CONSENT_STORAGE_KEY,
  readGuideAiConsent,
  writeGuideAiConsent,
} from "../data/guideAiConsentStorage";
import { buildGuideAiSystemPrompt, createGuideAiResponseSchema } from "../domain/guideAiPrompt";
import {
  DESKTOP_CHROME_USER_AGENT_DATA,
  DESKTOP_EDGE_USER_AGENT_DATA,
  MOBILE_CHROME_USER_AGENT_DATA,
  createFakeLanguageModel,
  flushPromises,
  stubUserAgentData,
  type FakeLanguageModel,
  type FakeLanguageModelOptions,
} from "../testing/fakeLanguageModel";
import { createGuideAiController } from "./guideAiController";

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));
vi.mock("@shared/lib/analytics/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@shared/lib/analytics/analytics")>()),
  track: trackMock,
}));

const NEVER_ANSWERS = (): Promise<string> => new Promise<string>(() => {});

// 매 테스트 새 컨트롤러(새로고침)를 만든다. 페이지에 하나인 guideAiController는 쓰지 않는다.
function setUp(options: FakeLanguageModelOptions = {}) {
  const fake = createFakeLanguageModel(options);
  vi.stubGlobal("LanguageModel", fake.api);

  return { fake, controller: createGuideAiController() };
}

async function setUpReady(options: FakeLanguageModelOptions = {}) {
  const setup = setUp(options);
  setup.controller.prepare();
  await flushPromises();
  expect(setup.controller.getStatus()).toEqual({ kind: "ready" });

  return setup;
}

// 질문마다 clone 하나를 쓰고 모두 destroy한다. 기본 세션은 페이지가 끝날 때까지 둔다(요구 10·11).
function expectEveryCloneDestroyed(fake: FakeLanguageModel, questionCount: number): void {
  expect(fake.clones()).toHaveLength(questionCount);
  expect(fake.clones().every((session) => session.isDestroyed)).toBe(true);
  expect(fake.baseSessions()).toHaveLength(1);
  expect(fake.baseSessions()[0].isDestroyed).toBe(false);
}

function expectStatusEvent(availability: string, consent: string): void {
  expect(trackMock).toHaveBeenCalledWith({ name: "guide_ai_status", availability, consent });
}

beforeEach(() => {
  vi.stubEnv("VITE_GUIDE_AI_ENABLED", "true");
  stubUserAgentData(DESKTOP_CHROME_USER_AGENT_DATA);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  stubUserAgentData(undefined);
  localStorage.clear();
  trackMock.mockClear();
});

describe("guideAiController 켜고 끄기·브라우저 판별", () => {
  test("환경 변수가 꺼져 있으면 LanguageModel을 건드리지 않고 이벤트도 남기지 않는다", async () => {
    vi.stubEnv("VITE_GUIDE_AI_ENABLED", "false");
    const { fake, controller } = setUp();

    controller.prepare();
    await flushPromises();

    expect(fake.availabilityCalls).toHaveLength(0);
    expect(fake.createCalls).toHaveLength(0);
    expect(controller.getStatus()).toEqual({ kind: "off" });
    expect(trackMock).not.toHaveBeenCalled();
  });

  test.each([
    ["데스크톱 엣지", DESKTOP_EDGE_USER_AGENT_DATA],
    ["모바일 크롬", MOBILE_CHROME_USER_AGENT_DATA],
    ["userAgentData 없음", undefined],
  ])("%s에서는 같은 이름 API가 있어도 부르지 않고 unsupported로 남긴다", async (_name, data) => {
    stubUserAgentData(data);
    const { fake, controller } = setUp();

    controller.prepare();
    await flushPromises();

    expect(fake.availabilityCalls).toHaveLength(0);
    expect(controller.getStatus()).toEqual({ kind: "off" });
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_ai_status",
      availability: "unsupported",
      consent: "unset",
    });
  });

  test("데스크톱 크롬이어도 LanguageModel이 없으면 off이고 unsupported로 남긴다", async () => {
    const controller = createGuideAiController();

    controller.prepare();
    await flushPromises();

    expect(controller.getStatus()).toEqual({ kind: "off" });
    expect(controller.canFindTopic()).toBe(false);
    expectStatusEvent("unsupported", "unset");
  });
});

describe("guideAiController availability별 상태", () => {
  test("available: availability()와 create()에 같은 출력 언어만 넘기고 'ko'는 선언하지 않는다", async () => {
    const { fake, controller } = setUp({ availability: "available" });

    controller.prepare();
    expect(controller.getStatus()).toEqual({ kind: "checking" });
    await flushPromises();

    expect(fake.availabilityCalls).toEqual([GUIDE_AI_CORE_OPTIONS]);
    expect(fake.createCalls).toHaveLength(1);
    const [createOptions] = fake.createCalls;
    expect(createOptions.expectedOutputs).toEqual(fake.availabilityCalls[0].expectedOutputs);
    expect(createOptions.expectedInputs).toBeUndefined();
    expect(createOptions.initialPrompts).toEqual([
      { role: "system", content: buildGuideAiSystemPrompt(GUIDE_TOPICS) },
    ]);
    expect(JSON.stringify(createOptions)).not.toContain('"ko"');
    expect(controller.getStatus()).toEqual({ kind: "ready" });
    expectStatusEvent("available", "unset");
  });

  test("prepare()를 여러 번 불러도 availability는 한 번만 확인한다", async () => {
    const { fake, controller } = setUp({ availability: "available" });

    controller.prepare();
    controller.prepare();
    await flushPromises();
    controller.prepare();

    expect(fake.availabilityCalls).toHaveLength(1);
    expect(fake.createCalls).toHaveLength(1);
  });

  test("downloadable: 동의 전에는 create()가 없고, 동의하면 같은 동기 구간에서 create()를 부른다", async () => {
    const { fake, controller } = setUp({ availability: "downloadable", holdCreate: true });

    controller.prepare();
    await flushPromises();
    expect(controller.getStatus()).toEqual({ kind: "offer" });
    expect(fake.createCalls).toHaveLength(0);
    expectStatusEvent("downloadable", "unset");

    controller.accept();
    // await 없이 바로 확인한다(클릭 처리 안의 사용자 활성화, 요구 4).
    expect(fake.createCalls).toHaveLength(1);
    expect(controller.getStatus()).toEqual({ kind: "downloading", progress: null });

    fake.emitDownloadProgress(0.42);
    expect(controller.getStatus()).toEqual({ kind: "downloading", progress: 0.42 });

    fake.finishCreate();
    await flushPromises();
    expect(controller.getStatus()).toEqual({ kind: "ready" });
    expect(localStorage.getItem(GUIDE_AI_CONSENT_STORAGE_KEY)).toBe("granted");
    expectStatusEvent("downloadable", "granted");
  });

  test("downloading: 진행률을 받으려고 create()를 한 번 부르고, 그동안 질문은 AI로 보내지 않는다", async () => {
    const { fake, controller } = setUp({ availability: "downloading", holdCreate: true });

    controller.prepare();
    await flushPromises();

    expect(fake.createCalls).toHaveLength(1);
    expect(fake.createCalls[0].monitor).toEqual(expect.any(Function));
    expect(controller.getStatus()).toEqual({ kind: "downloading", progress: null });
    expect(controller.canFindTopic()).toBe(false);
    await expect(
      controller.findTopicId("스탬프 모으는 법", null, new AbortController().signal)
    ).resolves.toBeNull();
    expect(fake.prompts).toHaveLength(0);
  });

  test("unavailable: off이고 create()를 부르지 않는다", async () => {
    const { fake, controller } = setUp({ availability: "unavailable" });

    controller.prepare();
    await flushPromises();

    expect(controller.getStatus()).toEqual({ kind: "off" });
    expect(fake.createCalls).toHaveLength(0);
    expectStatusEvent("unavailable", "unset");
  });

  test.each([
    ["거부(reject)하면", () => Promise.reject(new Error("blocked"))],
    [
      "바로 throw하면",
      () => {
        throw new Error("blocked");
      },
    ],
  ])("availability()가 %s off이고 unavailable로 남긴다", async (_name, availability) => {
    const fake = createFakeLanguageModel();
    vi.stubGlobal("LanguageModel", { ...fake.api, availability });
    const controller = createGuideAiController();

    controller.prepare();
    await flushPromises();

    expect(controller.getStatus()).toEqual({ kind: "off" });
    expect(fake.createCalls).toHaveLength(0);
    expectStatusEvent("unavailable", "unset");
  });

  test("create()가 실패하면 예외 없이 off가 되고 질문은 null이다", async () => {
    const { controller } = setUp({ createError: new Error("create failed") });

    controller.prepare();
    await flushPromises();

    expect(controller.getStatus()).toEqual({ kind: "off" });
    await expect(
      controller.findTopicId("스탬프 모으는 법", null, new AbortController().signal)
    ).resolves.toBeNull();
  });

  test("create()가 바로 throw해도 예외 없이 off가 된다", async () => {
    const fake = createFakeLanguageModel();
    vi.stubGlobal("LanguageModel", {
      ...fake.api,
      create: () => {
        throw new Error("create failed");
      },
    });
    const controller = createGuideAiController();

    controller.prepare();
    await flushPromises();

    expect(controller.getStatus()).toEqual({ kind: "off" });
  });
});

describe("guideAiController 거절과 다시 켜기", () => {
  test("downloadable에서 거절하면 기억하고, 새로고침해도 동의를 다시 묻지 않는다", async () => {
    const first = setUp({ availability: "downloadable" });
    first.controller.prepare();
    await flushPromises();

    first.controller.decline();

    expect(first.controller.getStatus()).toEqual({ kind: "declined" });
    expect(readGuideAiConsent()).toBe("declined");
    expectStatusEvent("downloadable", "declined");

    const reloaded = setUp({ availability: "downloadable" });
    reloaded.controller.prepare();
    await flushPromises();

    expect(reloaded.controller.getStatus()).toEqual({ kind: "declined" });
    expect(first.fake.createCalls).toHaveLength(0);
    expect(reloaded.fake.createCalls).toHaveLength(0);
  });

  test("'AI 찾기 켜기'는 동의로 기록하고 처음부터 다시 확인해 동의 카드를 다시 보여 준다", async () => {
    writeGuideAiConsent("declined");
    const { fake, controller } = setUp({ availability: "downloadable" });
    controller.prepare();
    await flushPromises();
    expect(controller.getStatus()).toEqual({ kind: "declined" });

    controller.turnOn();
    await flushPromises();

    expect(readGuideAiConsent()).toBe("granted");
    expect(fake.availabilityCalls).toHaveLength(2);
    expect(controller.getStatus()).toEqual({ kind: "offer" });
    expect(fake.createCalls).toHaveLength(0);
  });

  // plan.md 조정 1: 거절 기록은 내려받기 동의에만 쓴다. 모델이 이미 있으면 거절과 관계없이 AI를 쓴다.
  test("거절 기록이 있어도 available이면 기본 세션을 만들고 ready가 된다", async () => {
    writeGuideAiConsent("declined");
    const { fake, controller } = setUp({ availability: "available" });

    controller.prepare();
    await flushPromises();

    expect(controller.getStatus()).toEqual({ kind: "ready" });
    expect(fake.createCalls).toHaveLength(1);
    expect(controller.canFindTopic()).toBe(true);
    expectStatusEvent("available", "declined");
  });
});

describe("guideAiController.findTopicId", () => {
  test("AI가 고른 주제 id를 돌려주고, 스키마·signal·질문 글을 prompt()에 넘긴다", async () => {
    const { fake, controller } = await setUpReady({
      respond: () => '{"topic":"usage.stamps"}',
    });

    await expect(
      controller.findTopicId("도장 몇 개까지 받아?", null, new AbortController().signal)
    ).resolves.toBe("usage.stamps");

    expect(fake.prompts).toHaveLength(1);
    const [{ input, options }] = fake.prompts;
    expect(options.responseConstraint).toEqual(createGuideAiResponseSchema(GUIDE_TOPIC_IDS));
    expect(options.signal).toBeInstanceOf(AbortSignal);
    expect(input).toContain("Question: 도장 몇 개까지 받아?");
    expectEveryCloneDestroyed(fake, 1);
  });

  test.each([
    ["목록 밖 id", () => '{"topic":"usage.unknown"}'],
    ["깨진 JSON", () => "not json"],
    ['"other"', () => '{"topic":"other"}'],
    ["prompt() 실패", () => Promise.reject(new Error("model crashed"))],
  ])("%s → null이고 clone은 destroy된다", async (_name, respond) => {
    const { fake, controller } = await setUpReady({ respond });

    await expect(
      controller.findTopicId("스탬프 모으는 법", null, new AbortController().signal)
    ).resolves.toBeNull();

    expectEveryCloneDestroyed(fake, 1);
  });

  test("답이 5초 안에 오지 않으면 null이고 clone은 destroy된다", async () => {
    const { fake, controller } = await setUpReady({ respond: NEVER_ANSWERS });
    // act·setImmediate는 그대로 두고 시간 초과 타이머만 가짜로 돌린다.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const topicId = controller.findTopicId("스탬프 모으는 법", null, new AbortController().signal);
    await vi.advanceTimersByTimeAsync(GUIDE_AI_TIMEOUT_MS);

    await expect(topicId).resolves.toBeNull();
    expectEveryCloneDestroyed(fake, 1);
  });

  test("준비 중이면 기본 세션을 5초가 지나도 기다리고, 15초 안에 준비되지 않으면 묻지 않고 null이다(첫 질문)", async () => {
    const { fake, controller } = setUp({ availability: "available", holdCreate: true });
    controller.prepare();
    await flushPromises();
    expect(controller.getStatus()).toEqual({ kind: "preparing" });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let isSettled = false;

    const topicId = controller
      .findTopicId("스탬프 모으는 법", null, new AbortController().signal)
      .finally(() => {
        isSettled = true;
      });
    await vi.advanceTimersByTimeAsync(GUIDE_AI_TIMEOUT_MS);
    expect(isSettled).toBe(false); // AI 답 5초는 세션 기다림에 쓰지 않는다
    await vi.advanceTimersByTimeAsync(GUIDE_AI_SESSION_TIMEOUT_MS - GUIDE_AI_TIMEOUT_MS);

    await expect(topicId).resolves.toBeNull();
    expect(fake.prompts).toHaveLength(0);
  });

  test("기본 세션이 늦게 준비되면 AI 답은 그때부터 새로 5초를 기다린다", async () => {
    let answer: (raw: string) => void = () => {};
    const { fake, controller } = setUp({
      holdCreate: true,
      respond: () =>
        new Promise<string>((resolve) => {
          answer = resolve;
        }),
    });
    controller.prepare();
    await flushPromises();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const topicId = controller.findTopicId("스탬프 모으는 법", null, new AbortController().signal);
    await vi.advanceTimersByTimeAsync(GUIDE_AI_SESSION_TIMEOUT_MS - 1_000); // 세션 상한 1초 전
    fake.finishCreate();
    // 질문 전체로는 15초를 넘었지만 세션이 준비된 뒤로는 5초가 안 됐다.
    await vi.advanceTimersByTimeAsync(GUIDE_AI_TIMEOUT_MS - 1_000);
    expect(fake.prompts).toHaveLength(1);
    answer('{"topic":"usage.stamps"}');

    await expect(topicId).resolves.toBe("usage.stamps");
    expectEveryCloneDestroyed(fake, 1);
  });

  test("부른 쪽이 중단하면 null이고 clone은 destroy된다", async () => {
    const { fake, controller } = await setUpReady({ respond: NEVER_ANSWERS });
    const caller = new AbortController();

    const topicId = controller.findTopicId("스탬프 모으는 법", null, caller.signal);
    await flushPromises(); // clone을 만들고 prompt()를 기다리는 중
    caller.abort();

    await expect(topicId).resolves.toBeNull();
    expectEveryCloneDestroyed(fake, 1);
  });

  test("이미 중단된 signal이면 묻지 않고 null이다", async () => {
    const { fake, controller } = await setUpReady({
      respond: () => '{"topic":"usage.stamps"}',
    });
    const caller = new AbortController();
    caller.abort();

    await expect(
      controller.findTopicId("스탬프 모으는 법", null, caller.signal)
    ).resolves.toBeNull();

    expect(fake.prompts).toHaveLength(0);
    expect(fake.clones()).toHaveLength(0);
  });

  test("질문 여러 개를 물어도 질문마다 clone 하나를 쓰고 모두 destroy한다", async () => {
    const answers = ['{"topic":"usage.stamps"}', "not json", '{"topic":"other"}'];
    const { fake, controller } = await setUpReady({
      respond: () => answers.shift() ?? '{"topic":"other"}',
    });

    for (const question of ["스탬프", "코스", "점심"]) {
      await controller.findTopicId(question, null, new AbortController().signal);
    }

    expectEveryCloneDestroyed(fake, 3);
  });

  test("prepare() 바로 뒤, availability가 끝나기 전에 물어도 기다렸다가 AI id를 돌려준다", async () => {
    const { fake, controller } = setUp({ respond: () => '{"topic":"usage.course"}' });

    controller.prepare();
    expect(controller.getStatus()).toEqual({ kind: "checking" });
    expect(controller.canFindTopic()).toBe(true);

    await expect(
      controller.findTopicId("코스 순서 바꾸기", null, new AbortController().signal)
    ).resolves.toBe("usage.course");
    expectEveryCloneDestroyed(fake, 1);
  });
});

describe("guideAiController.findTopicId 개발 콘솔 기록", () => {
  // 원문이 기록에 들어가는지 찾기 쉽게 주제와 관계없는 표시 글자를 붙였다.
  const QUESTION = "밤에 가면 예쁜 곳 표시는 뭐야 비밀문장N3";
  // 질문 하나의 결과. prepare()가 남기는 availability·session-ready·session-error는 세지 않는다.
  const RESULT_KINDS = ["skipped", "aborted", "timeout", "error", "topic", "other", "invalid"];
  const PROMPT_TIMING = {
    sessionMs: expect.any(Number),
    cloneMs: expect.any(Number),
    promptMs: expect.any(Number),
    ms: expect.any(Number),
  };
  let consoleInfo: MockInstance<typeof console.info>;

  beforeEach(() => {
    vi.stubEnv("DEV", true); // 개발 빌드에서만 남긴다
    consoleInfo = vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleInfo.mockRestore();
  });

  // 결과 기록은 정확히 한 줄이고, 어느 기록에도 질문 원문이 없다.
  function expectOneResultLog(kind: string, detail: Record<string, unknown>): void {
    const calls: unknown[][] = consoleInfo.mock.calls;
    const results = calls.filter(([, logged]) => RESULT_KINDS.includes(String(logged)));

    expect(results).toEqual([["[guide-ai]", kind, detail]]);
    expect(JSON.stringify(calls)).not.toContain(QUESTION);
  }

  test("AI를 쓸 상태가 아니면 skipped와 그때 상태를 남긴다", async () => {
    const { controller } = setUp(); // prepare() 전이라 off

    await controller.findTopicId(QUESTION, null, new AbortController().signal);

    expectOneResultLog("skipped", { status: "off" });
  });

  test("확인 중에 물었는데 기다린 기본 세션이 없으면(downloadable) skipped와 끝난 뒤 상태를 남긴다", async () => {
    const { controller } = setUp({ availability: "downloadable" });
    controller.prepare();
    expect(controller.getStatus()).toEqual({ kind: "checking" });

    await controller.findTopicId(QUESTION, null, new AbortController().signal);

    expectOneResultLog("skipped", { status: "offer" });
  });

  test("이미 멈춘 signal이면 aborted {ms: 0}을 남긴다", async () => {
    const { controller } = await setUpReady();
    const caller = new AbortController();
    caller.abort();

    await controller.findTopicId(QUESTION, null, caller.signal);

    expectOneResultLog("aborted", { ms: 0 });
  });

  test("묻는 중에 부른 쪽이 멈추면 timeout이 아니라 aborted와 단계별 시간을 남긴다", async () => {
    const { controller } = await setUpReady({ respond: NEVER_ANSWERS });
    const caller = new AbortController();

    const topicId = controller.findTopicId(QUESTION, null, caller.signal);
    await flushPromises(); // clone을 만들고 prompt()를 기다리는 중
    caller.abort();
    await topicId;

    expectOneResultLog("aborted", PROMPT_TIMING);
  });

  test("기본 세션을 기다리다 15초가 넘으면 timeout stage session을 남긴다", async () => {
    const { controller } = setUp({ holdCreate: true });
    controller.prepare();
    await flushPromises();
    expect(controller.getStatus()).toEqual({ kind: "preparing" });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const topicId = controller.findTopicId(QUESTION, null, new AbortController().signal);
    await vi.advanceTimersByTimeAsync(GUIDE_AI_SESSION_TIMEOUT_MS);
    await topicId;

    expectOneResultLog("timeout", { stage: "session", ms: expect.any(Number) });
  });

  test("답을 기다리다 5초가 넘으면 timeout stage prompt와 단계별 시간을 남긴다", async () => {
    const { controller } = await setUpReady({ respond: NEVER_ANSWERS });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const topicId = controller.findTopicId(QUESTION, null, new AbortController().signal);
    await vi.advanceTimersByTimeAsync(GUIDE_AI_TIMEOUT_MS);
    await topicId;

    expectOneResultLog("timeout", { stage: "prompt", ...PROMPT_TIMING });
  });

  // 리뷰 M2: 세션이 늦게 준비돼도 AI 답 상한 5초는 그때부터 따로 건다(질문 시작 기준 15초에 끊기지도, 끝없이 기다리지도 않는다).
  test("기본 세션이 늦게 준비된 뒤 답이 5초를 넘기면 timeout stage prompt 한 줄을 남기고 null이다", async () => {
    const { fake, controller } = setUp({ holdCreate: true, respond: NEVER_ANSWERS });
    controller.prepare();
    await flushPromises();
    expect(controller.getStatus()).toEqual({ kind: "preparing" });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let isSettled = false;

    const topicId = controller
      .findTopicId(QUESTION, null, new AbortController().signal)
      .finally(() => {
        isSettled = true;
      });
    await vi.advanceTimersByTimeAsync(GUIDE_AI_SESSION_TIMEOUT_MS - 1_000); // 세션 상한 1초 전
    fake.finishCreate();
    await vi.advanceTimersByTimeAsync(GUIDE_AI_TIMEOUT_MS - 1_000);
    expect(isSettled).toBe(false); // 질문 전체로는 15초를 넘었지만 세션 준비 뒤로는 5초가 안 됐다
    await vi.advanceTimersByTimeAsync(1_000);
    expect(isSettled).toBe(true);

    await expect(topicId).resolves.toBeNull();
    expectOneResultLog("timeout", { stage: "prompt", ...PROMPT_TIMING });
    expectEveryCloneDestroyed(fake, 1);
  });

  test("prompt()가 실패하면 error와 stage·오류 이름·메시지를 남긴다", async () => {
    const { controller } = await setUpReady({
      respond: () => Promise.reject(new Error("model crashed")),
    });

    await controller.findTopicId(QUESTION, null, new AbortController().signal);

    expectOneResultLog("error", {
      stage: "prompt",
      name: "Error",
      message: "model crashed",
      ...PROMPT_TIMING,
    });
  });

  test("AI가 목록 안 주제를 고르면 topic과 topicId·응답 원문을 남긴다", async () => {
    const raw = '{"topic":"usage.stamps"}';
    const { controller } = await setUpReady({ respond: () => raw });

    await controller.findTopicId(QUESTION, null, new AbortController().signal);

    expectOneResultLog("topic", { topicId: "usage.stamps", raw, ...PROMPT_TIMING });
  });

  test.each([
    ['"other" → other', '{"topic":"other"}', "other"],
    ["목록 밖 id → invalid", '{"topic":"usage.unknown"}', "invalid"],
    ["깨진 JSON → invalid", "not json", "invalid"],
  ])("%s, 응답 원문을 함께 남긴다", async (_name, raw, kind) => {
    const { controller } = await setUpReady({ respond: () => raw });

    await controller.findTopicId(QUESTION, null, new AbortController().signal);

    expectOneResultLog(kind, { raw, ...PROMPT_TIMING });
  });
});
