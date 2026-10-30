// 테스트 전용 가짜 크롬 Prompt API(REQ-F-010 요구 21). vitest를 import하지 않는 순수 TS다.
// 테스트에서 vi.stubGlobal("LanguageModel", fake.api)로 넣는다. 운영 코드는 이 파일을 import하지 않는다.
import type {
  LanguageModelAvailability,
  LanguageModelCreateCoreOptions,
  LanguageModelCreateOptions,
  LanguageModelPromptOptions,
  LanguageModelSession,
  LanguageModelStatic,
  UserAgentData,
} from "../data/languageModel";

export type FakeLanguageModelOptions = {
  availability?: LanguageModelAvailability;
  // 질문 하나에 돌려줄 원문. 끝나지 않는 Promise를 돌려주면 시간 초과를 흉내 낸다.
  respond?: (input: string) => string | Promise<string>;
  holdCreate?: boolean; // true면 finishCreate() 전까지 create()가 끝나지 않는다(내려받는 중)
  createError?: Error;
};

export type FakeLanguageModelSession = LanguageModelSession & {
  readonly isClone: boolean;
  readonly isDestroyed: boolean;
};

export function createFakeLanguageModel({
  availability = "available",
  respond = () => '{"topic":"other"}',
  holdCreate = false,
  createError,
}: FakeLanguageModelOptions = {}) {
  const availabilityCalls: LanguageModelCreateCoreOptions[] = [];
  const createCalls: LanguageModelCreateOptions[] = [];
  const prompts: { input: string; options: LanguageModelPromptOptions }[] = [];
  const sessions: FakeLanguageModelSession[] = [];
  const monitors: EventTarget[] = [];
  let finishCreate = (): void => {};

  function createSession(isClone: boolean): FakeLanguageModelSession {
    let isDestroyed = false;
    const session: FakeLanguageModelSession = {
      isClone,
      get isDestroyed() {
        return isDestroyed;
      },
      // 중단된 clone은 세션을 만들지 않는다(만들고 버리면 destroy 확인이 틀어진다).
      clone: (options = {}) =>
        Promise.resolve().then(() => {
          if (options.signal?.aborted) throw options.signal.reason;
          return createSession(true);
        }),
      prompt: (input, options = {}) => {
        prompts.push({ input, options });
        if (isDestroyed) {
          return Promise.reject(new DOMException("Session destroyed", "InvalidStateError"));
        }
        return abortable(
          Promise.resolve().then(() => respond(input)),
          options.signal
        );
      },
      destroy: () => {
        isDestroyed = true;
      },
    };
    sessions.push(session);
    return session;
  }

  const api: LanguageModelStatic = {
    availability: (options = {}) => {
      availabilityCalls.push(options);
      return Promise.resolve(availability);
    },
    create: (options = {}) => {
      createCalls.push(options);
      const monitor = new EventTarget();
      monitors.push(monitor);
      options.monitor?.(monitor);
      if (createError) return Promise.reject(createError);
      if (!holdCreate) return Promise.resolve(createSession(false));
      return new Promise<LanguageModelSession>((resolve) => {
        finishCreate = () => resolve(createSession(false));
      });
    },
  };

  return {
    api,
    availabilityCalls,
    createCalls,
    prompts,
    clones: () => sessions.filter((session) => session.isClone),
    baseSessions: () => sessions.filter((session) => !session.isClone),
    // 크롬처럼 loaded(0~1)를 가진 downloadprogress를 보낸다. jsdom ProgressEvent의 정수 변환을 피하려고 Event에 붙인다.
    emitDownloadProgress: (loaded: number) =>
      monitors.forEach((monitor) =>
        monitor.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded, total: 1 }))
      ),
    finishCreate: () => finishCreate(),
  };
}

export type FakeLanguageModel = ReturnType<typeof createFakeLanguageModel>;

function abortable<T>(promise: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    promise.then(resolve, reject);
  });
}

export const DESKTOP_CHROME_USER_AGENT_DATA: UserAgentData = {
  brands: [
    { brand: "Google Chrome", version: "148" },
    { brand: "Chromium", version: "148" },
    { brand: "Not_A Brand", version: "24" },
  ],
  mobile: false,
};
export const DESKTOP_EDGE_USER_AGENT_DATA: UserAgentData = {
  brands: [
    { brand: "Microsoft Edge", version: "148" },
    { brand: "Chromium", version: "148" },
  ],
  mobile: false,
};
export const MOBILE_CHROME_USER_AGENT_DATA: UserAgentData = {
  ...DESKTOP_CHROME_USER_AGENT_DATA,
  mobile: true,
};

// jsdom navigator에는 userAgentData가 없다. undefined를 넣으면 파이어폭스·사파리처럼 된다.
export function stubUserAgentData(userAgentData: UserAgentData | undefined): void {
  Object.defineProperty(window.navigator, "userAgentData", {
    value: userAgentData,
    configurable: true,
  });
}

// 가짜 API는 모두 마이크로태스크로 끝난다. 매크로태스크 한 번을 기다리면 이어진 then이 다 돈다.
// 가짜 타이머(setTimeout)를 켠 동안에는 쓰지 말고 vi.advanceTimersByTimeAsync를 쓴다.
export function flushPromises(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}
