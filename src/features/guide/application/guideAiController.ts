import { track } from "@shared/lib/analytics/analytics";

import {
  GUIDE_AI_CORE_OPTIONS,
  GUIDE_AI_SESSION_TIMEOUT_MS,
  GUIDE_AI_TIMEOUT_MS,
  isGuideAiEnabled,
} from "../config/guideAiConfig";
import { GUIDE_TOPICS, GUIDE_TOPIC_IDS, type GuideTopicId } from "../config/guideTopics";
import {
  readGuideAiConsent,
  writeGuideAiConsent,
  type GuideAiConsent,
} from "../data/guideAiConsentStorage";
import {
  getLanguageModel,
  isDesktopChrome,
  readDownloadProgress,
  type LanguageModelAvailability,
  type LanguageModelSession,
  type LanguageModelStatic,
} from "../data/languageModel";
import {
  buildGuideAiQuestionPrompt,
  buildGuideAiSystemPrompt,
  classifyGuideAiAnswer,
  createGuideAiResponseSchema,
} from "../domain/guideAiPrompt";
import type { GuideSituation } from "../domain/guideChips";
import {
  describeGuideAiError,
  logGuideAi,
  type GuideAiStage,
  type GuideAiSteps,
} from "./guideAiDebugLog";

export type GuideAiStatus =
  | { kind: "off" } // AI 화면 없음: 꺼짐·크롬 아님·API 없음·unavailable·오류
  | { kind: "checking" } // availability() 확인 중
  | { kind: "offer" } // downloadable: 동의 카드
  | { kind: "declined" } // downloadable에서 거절함: 'AI 찾기 켜기'
  | { kind: "downloading"; progress: number | null }
  | { kind: "preparing" } // 기본 세션 만드는 중
  | { kind: "ready" };

type GuideAiAvailability = LanguageModelAvailability | "unsupported";

const OFF: GuideAiStatus = { kind: "off" };
const SYSTEM_PROMPT = buildGuideAiSystemPrompt(GUIDE_TOPICS);
const RESPONSE_SCHEMA = createGuideAiResponseSchema(GUIDE_TOPIC_IDS);

export function createGuideAiController() {
  let status: GuideAiStatus = OFF;
  let hasPrepared = false;
  let languageModel: LanguageModelStatic | null = null;
  let availability: GuideAiAvailability = "unsupported";
  let baseSession: LanguageModelSession | null = null;
  // 확인·준비 중에 들어온 질문이 기다릴 기본 세션. 쓸 수 없으면 null로 끝나고, 거부(reject)되지 않는다.
  let pendingBaseSession: Promise<LanguageModelSession | null> = Promise.resolve(null);
  const listeners = new Set<() => void>();

  function setStatus(next: GuideAiStatus): void {
    status = next;
    listeners.forEach((listener) => listener());
  }

  function report(consent: GuideAiConsent = readGuideAiConsent()): void {
    track({ name: "guide_ai_status", availability, consent });
    logGuideAi({ kind: "availability", value: availability, consent });
  }

  // 패널을 열 때(요구 1)와 입구 입력칸에 포커스가 갈 때 부른다. 페이지 로드 때는 부르지 않는다(인트로 3D와 GPU를 나눠 쓴다).
  // 페이지에서 처음 한 번만 확인한다. 꺼져 있으면 LanguageModel을 건드리지 않는다.
  function prepare(): void {
    if (hasPrepared || !isGuideAiEnabled()) return;
    hasPrepared = true;
    languageModel = isDesktopChrome() ? getLanguageModel() : null;
    if (!languageModel) {
      report(); // availability "unsupported"
      return;
    }
    setStatus({ kind: "checking" });
    pendingBaseSession = checkAvailability(languageModel);
  }

  async function checkAvailability(
    model: LanguageModelStatic
  ): Promise<LanguageModelSession | null> {
    availability = await readAvailability(model);
    const consent = readGuideAiConsent();
    report(consent);
    if (availability === "unavailable") {
      setStatus(OFF);
      return null;
    }
    // 거절 기록은 내려받기 동의를 다시 묻지 않는 데만 쓴다. 모델이 이미 있으면 거절과 관계없이 AI를 쓴다.
    if (availability === "downloadable") {
      setStatus(consent === "declined" ? { kind: "declined" } : { kind: "offer" });
      return null;
    }
    const creating = createBaseSession(model, availability === "downloading");

    // 내려받는 동안 들어온 질문은 기다리지 않고 검색어 찾기로 간다(요구 5).
    return availability === "downloading" ? null : creating;
  }

  // 동의 버튼에서는 이 함수가 클릭 처리 안에서 바로 create()를 부른다(요구 4, 사용자 활성화). 이 앞에 await를 두지 않는다.
  function createBaseSession(
    model: LanguageModelStatic,
    isDownloading: boolean
  ): Promise<LanguageModelSession | null> {
    setStatus(isDownloading ? { kind: "downloading", progress: null } : { kind: "preparing" });
    const startedAt = performance.now();
    // Promise 실행 함수는 바로 돌아서 create()가 이 자리에서 불린다. create()가 바로 throw해도 거부로 받는다.
    const creating = new Promise<LanguageModelSession>((resolve) =>
      resolve(
        model.create({
          ...GUIDE_AI_CORE_OPTIONS,
          initialPrompts: [{ role: "system", content: SYSTEM_PROMPT }],
          monitor: (monitor) => monitor.addEventListener("downloadprogress", updateProgress),
        })
      )
    );

    return creating.then(
      (session) => {
        baseSession = session;
        setStatus({ kind: "ready" });
        logGuideAi({ kind: "session-ready", ms: elapsedMs(startedAt) });
        return session;
      },
      (error: unknown) => {
        setStatus(OFF); // 오류 화면 없이 검색어 찾기만 쓴다
        logGuideAi({ kind: "session-error", ...describeGuideAiError(error) });
        return null;
      }
    );
  }

  function updateProgress(event: Event): void {
    const progress = readDownloadProgress(event);
    // 이미 받아 둔 모델도 0·1 이벤트가 올 수 있다. 내려받는 중일 때만 보여 준다.
    if (status.kind !== "downloading" || progress === status.progress) return;
    setStatus({ kind: "downloading", progress });
  }

  function accept(): void {
    if (!languageModel || status.kind !== "offer") return;
    writeGuideAiConsent("granted");
    void createBaseSession(languageModel, true);
    report("granted");
  }

  // 거절(요구 7). 기억해 두고 다시 묻지 않는다.
  function decline(): void {
    writeGuideAiConsent("declined");
    setStatus({ kind: "declined" });
    report("declined");
  }

  // 'AI 찾기 켜기'(요구 8). 동의로 기록하고 처음부터 다시 확인한다.
  function turnOn(): void {
    writeGuideAiConsent("granted");
    hasPrepared = false;
    prepare();
  }

  // 확인·기본 세션 준비 중. 이때 온 질문은 검색어 찾기를 먼저 보고(useGuideHelp), 못 찾을 때만 세션을 기다린다.
  function isPreparing(): boolean {
    return status.kind === "checking" || status.kind === "preparing";
  }

  function canFindTopic(): boolean {
    return isPreparing() || status.kind === "ready";
  }

  // AI가 고른 주제 id. "other"·목록 밖 id·깨진 JSON·시간 초과·중단·오류는 모두 null(=검색어 찾기)이다.
  // 시간 상한은 단계마다 따로 건다: 기본 세션 기다림 15초(준비 중일 때만), 그다음 AI 답 5초.
  async function findTopicId(
    question: string,
    situation: GuideSituation | null,
    signal: AbortSignal
  ): Promise<GuideTopicId | null> {
    // 개발 콘솔 기록(logGuideAi)은 질문마다 결과 하나만 남긴다.
    if (!canFindTopic()) {
      logGuideAi({ kind: "skipped", status: status.kind });
      return null;
    }
    if (signal.aborted) {
      logGuideAi({ kind: "aborted", ms: 0 });
      return null;
    }
    const startedAt = performance.now();
    const steps: GuideAiSteps = {};
    let stage: GuideAiStage = "session";
    const attempt = new AbortController();
    const abortAttempt = (): void => attempt.abort(signal.reason);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limitAttempt = (ms: number): void => {
      clearTimeout(timer);
      timer = setTimeout(
        () => attempt.abort(new DOMException("Guide AI timed out", "TimeoutError")),
        ms
      );
    };
    signal.addEventListener("abort", abortAttempt, { once: true });
    try {
      limitAttempt(GUIDE_AI_SESSION_TIMEOUT_MS); // ready면 기다리지 않고 바로 아래에서 5초로 바꾼다
      const base = baseSession ?? (await untilAborted(pendingBaseSession, attempt.signal));
      steps.sessionMs = elapsedMs(startedAt);
      if (!base) {
        logGuideAi({ kind: "skipped", status: status.kind });
        return null;
      }
      stage = "prompt";
      limitAttempt(GUIDE_AI_TIMEOUT_MS);
      const raw = await promptAnswer(base, question, situation, attempt.signal, steps);
      const answer = classifyGuideAiAnswer(raw, GUIDE_TOPIC_IDS);
      const timing = { ...steps, ms: elapsedMs(startedAt) };
      logGuideAi(
        answer.kind === "topic"
          ? { kind: "topic", topicId: answer.id, raw, ...timing }
          : { kind: answer.kind, raw, ...timing }
      );

      return answer.kind === "topic" ? answer.id : null;
    } catch (error) {
      const timing = { ...steps, ms: elapsedMs(startedAt) };
      // 밖에서 멈춘 것(새 질문·닫기)을 먼저 본다. 아니면서 attempt가 멈췄으면 단계별 시간 상한이다.
      if (signal.aborted) logGuideAi({ kind: "aborted", ...timing });
      else if (attempt.signal.aborted) logGuideAi({ kind: "timeout", stage, ...timing });
      else logGuideAi({ kind: "error", stage, ...describeGuideAiError(error), ...timing });
      return null;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", abortAttempt);
    }
  }

  return {
    getStatus: (): GuideAiStatus => status,
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    prepare,
    accept,
    decline,
    turnOn,
    isPreparing,
    canFindTopic,
    findTopicId,
  };
}

export type GuideAiController = ReturnType<typeof createGuideAiController>;

// 페이지에 하나. 인트로·메인지도 라우트가 같이 쓴다. 기본 세션은 페이지가 끝날 때까지 둔다.
export const guideAiController = createGuideAiController();

async function readAvailability(model: LanguageModelStatic): Promise<LanguageModelAvailability> {
  try {
    return await model.availability(GUIDE_AI_CORE_OPTIONS);
  } catch {
    return "unavailable";
  }
}

// 질문마다 기본 세션을 clone()해서 묻고, 결과와 관계없이 바로 destroy()한다(요구 10·11).
// 모델 응답 원문(JSON)을 돌려주고, clone·prompt에 걸린 시간을 steps에 적는다.
async function promptAnswer(
  base: LanguageModelSession,
  question: string,
  situation: GuideSituation | null,
  signal: AbortSignal,
  steps: GuideAiSteps
): Promise<string> {
  const cloneStartedAt = performance.now();
  const session = await base.clone({ signal });
  steps.cloneMs = elapsedMs(cloneStartedAt);
  const promptStartedAt = performance.now();
  try {
    return await session.prompt(buildGuideAiQuestionPrompt(question, situation), {
      responseConstraint: RESPONSE_SCHEMA,
      signal,
    });
  } finally {
    steps.promptMs = elapsedMs(promptStartedAt);
    session.destroy();
  }
}

function elapsedMs(startedAt: number): number {
  return Math.round(performance.now() - startedAt);
}

function untilAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const onAbort = (): void => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}
