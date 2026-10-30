import { track } from "@shared/lib/analytics/analytics";

import {
  GUIDE_AI_CORE_OPTIONS,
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
  createGuideAiResponseSchema,
  parseGuideAiTopicId,
} from "../domain/guideAiPrompt";
import type { GuideSituation } from "../domain/guideChips";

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
  }

  // 패널을 열 때 부른다(요구 1). 페이지에서 처음 한 번만 확인한다. 꺼져 있으면 LanguageModel을 건드리지 않는다.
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
        return session;
      },
      () => {
        setStatus(OFF); // 오류 화면 없이 검색어 찾기만 쓴다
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

  function canFindTopic(): boolean {
    return status.kind === "checking" || status.kind === "preparing" || status.kind === "ready";
  }

  // AI가 고른 주제 id. "other"·목록 밖 id·깨진 JSON·5초 초과·중단·오류는 모두 null(=검색어 찾기)이다.
  async function findTopicId(
    question: string,
    situation: GuideSituation | null,
    signal: AbortSignal
  ): Promise<GuideTopicId | null> {
    if (!canFindTopic() || signal.aborted) return null;
    const attempt = new AbortController();
    const abortAttempt = (): void => attempt.abort(signal.reason);
    const timer = setTimeout(
      () => attempt.abort(new DOMException("Guide AI timed out", "TimeoutError")),
      GUIDE_AI_TIMEOUT_MS
    );
    signal.addEventListener("abort", abortAttempt, { once: true });
    try {
      const base = baseSession ?? (await untilAborted(pendingBaseSession, attempt.signal));

      return base ? await promptTopicId(base, question, situation, attempt.signal) : null;
    } catch {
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
async function promptTopicId(
  base: LanguageModelSession,
  question: string,
  situation: GuideSituation | null,
  signal: AbortSignal
): Promise<GuideTopicId | null> {
  const session = await base.clone({ signal });
  try {
    const answer = await session.prompt(buildGuideAiQuestionPrompt(question, situation), {
      responseConstraint: RESPONSE_SCHEMA,
      signal,
    });

    return parseGuideAiTopicId(answer, GUIDE_TOPIC_IDS);
  } finally {
    session.destroy();
  }
}

function untilAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const onAbort = (): void => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}
