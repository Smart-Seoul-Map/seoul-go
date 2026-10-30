// 질문 하나에 AI를 기다리는 최대 시간(REQ-F-010 요구 15). 넘으면 검색어 찾기 결과를 보여 준다.
export const GUIDE_AI_TIMEOUT_MS = 5_000;

// 출력은 영문 주제 id JSON이라 "en"만 선언한다. 입력 언어는 선언하지 않는다
// ('ko'는 Prompt API 공식 지원 언어가 아니라 NotSupportedError). availability()와 create()에 같은 값을 넘긴다.
export const GUIDE_AI_CORE_OPTIONS = {
  expectedOutputs: [{ type: "text", languages: ["en"] }],
} as const;

const GUIDE_AI_DEFAULT_BRANCH = "dev";

// 기능 전체 켜고 끄기(요구 18). VITE_GUIDE_AI_ENABLED가 "true"/"false"면 따르고, 비어 있으면 dev 빌드만 켠다.
// main은 Google 생성형 AI 금지 사용 정책 확인 전까지 끈다. 테스트의 stubEnv가 먹도록 부를 때마다 읽는다.
export function isGuideAiEnabled(): boolean {
  const override: unknown = import.meta.env.VITE_GUIDE_AI_ENABLED;
  if (override === "true" || override === "false") return override === "true";

  return import.meta.env.CF_PAGES_BRANCH === GUIDE_AI_DEFAULT_BRANCH;
}
