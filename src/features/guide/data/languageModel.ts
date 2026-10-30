// 크롬 내장 AI Prompt API(LanguageModel) 중 이 기능이 쓰는 부분만 선언한다. TypeScript DOM 타입에 아직 없다.
// 전역(ambient) 선언 대신 이 모듈 타입으로만 쓴다. 정본 WebIDL: https://webmachinelearning.github.io/prompt-api/
export type LanguageModelAvailability =
  "unavailable" | "downloadable" | "downloading" | "available";

export type LanguageModelExpected = {
  type: "text" | "image" | "audio";
  languages?: readonly string[];
};

export type LanguageModelMessage = { role: "system" | "user" | "assistant"; content: string };

export type LanguageModelCreateCoreOptions = {
  expectedInputs?: readonly LanguageModelExpected[];
  expectedOutputs?: readonly LanguageModelExpected[];
};

export type LanguageModelCreateOptions = LanguageModelCreateCoreOptions & {
  signal?: AbortSignal;
  // 내려받기 진행률: monitor에 "downloadprogress" 이벤트(loaded 0~1, total 1)가 온다.
  monitor?: (monitor: EventTarget) => void;
  initialPrompts?: readonly LanguageModelMessage[];
};

export type LanguageModelPromptOptions = {
  // JSON Schema. 답은 JSON 문자열로 온다.
  responseConstraint?: Readonly<Record<string, unknown>>;
  omitResponseConstraintInput?: boolean;
  signal?: AbortSignal;
};

export type LanguageModelSession = {
  prompt: (input: string, options?: LanguageModelPromptOptions) => Promise<string>;
  clone: (options?: { signal?: AbortSignal }) => Promise<LanguageModelSession>;
  destroy: () => void;
};

export type LanguageModelStatic = {
  availability: (options?: LanguageModelCreateCoreOptions) => Promise<LanguageModelAvailability>;
  create: (options?: LanguageModelCreateOptions) => Promise<LanguageModelSession>;
};

type UserAgentBrand = { brand: string; version: string };
export type UserAgentData = { brands: readonly UserAgentBrand[]; mobile: boolean };

type GlobalWithLanguageModel = typeof globalThis & { LanguageModel?: LanguageModelStatic };
type NavigatorWithUserAgentData = Navigator & { userAgentData?: UserAgentData };

const DESKTOP_CHROME_BRAND = "Google Chrome";

export function getLanguageModel(): LanguageModelStatic | null {
  return (globalThis as GlobalWithLanguageModel).LanguageModel ?? null;
}

// 엣지 등 다른 크로미움 브라우저도 같은 이름의 LanguageModel을 시험 중이다(모델이 다름). API가 있어도 데스크톱 크롬일 때만 쓴다.
// userAgentData가 없는 브라우저(파이어폭스·사파리·iOS 크롬)는 크롬이 아닌 것으로 본다.
export function isDesktopChrome(navigatorValue: NavigatorWithUserAgentData = navigator): boolean {
  const userAgentData = navigatorValue.userAgentData;
  if (!userAgentData || userAgentData.mobile) return false;

  return userAgentData.brands.some(({ brand }) => brand === DESKTOP_CHROME_BRAND);
}

// downloadprogress 이벤트의 loaded(0~1). 숫자가 아니면 진행 정도를 모르는 것으로 본다.
export function readDownloadProgress(event: Event): number | null {
  return "loaded" in event && typeof event.loaded === "number" ? event.loaded : null;
}
