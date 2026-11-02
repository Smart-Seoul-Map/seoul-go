// 질문 하나에 AI 답(clone·prompt)을 기다리는 최대 시간(REQ-F-010 요구 15). 넘으면 검색어 찾기 결과를 보여 준다.
export const GUIDE_AI_TIMEOUT_MS = 5_000;

// 준비 중(checking·preparing)에 들어온 질문이 기본 세션을 기다리는 최대 시간(REQ-F-010 요구 15).
// 요구 15는 준비 대기 15초 + AI 답 5초다. 준비가 끝난 뒤(ready)에는 기다리지 않는다. 넘으면 검색어 찾기 결과를 보여 준다.
export const GUIDE_AI_SESSION_TIMEOUT_MS = 15_000;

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
