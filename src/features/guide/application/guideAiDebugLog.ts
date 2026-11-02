// AI 주제 찾기가 어떻게 끝났는지 개발 빌드 콘솔에만 남긴다. 운영 빌드에서는 아무것도 하지 않는다.
// 질문 원문은 넣지 않는다. raw는 모델이 돌려준 JSON뿐이다.

// 시간이 넘었을 때 무엇을 기다리고 있었는지: 기본 세션(session) 또는 clone·prompt(prompt).
export type GuideAiStage = "session" | "prompt";

// 단계별 시간. 거기까지 가지 못했으면 비어 있다.
export type GuideAiSteps = {
  sessionMs?: number; // 기본 세션 기다림
  cloneMs?: number;
  promptMs?: number;
};

export type GuideAiTiming = GuideAiSteps & { ms: number }; // ms: 질문 하나 전체

export type GuideAiDebugEvent =
  | { kind: "availability"; value: string; consent: string }
  | { kind: "session-ready"; ms: number }
  | { kind: "session-error"; name: string; message: string }
  | { kind: "skipped"; status: string }
  | { kind: "keyword-first"; topicId: string; status: string } // 준비 중이라 검색어 찾기로 바로 답함
  | ({ kind: "topic"; topicId: string; raw: string } & GuideAiTiming)
  | ({ kind: "other" | "invalid"; raw: string } & GuideAiTiming)
  | ({ kind: "timeout"; stage: GuideAiStage } & GuideAiTiming)
  | ({ kind: "aborted" } & GuideAiTiming)
  | ({ kind: "error"; stage: GuideAiStage; name: string; message: string } & GuideAiTiming);

export function logGuideAi(event: GuideAiDebugEvent): void {
  if (!import.meta.env.DEV) return;
  const { kind, ...detail } = event;
  console.info("[guide-ai]", kind, detail);
}

export function describeGuideAiError(error: unknown): { name: string; message: string } {
  return error instanceof Error
    ? { name: error.name, message: error.message }
    : { name: "unknown", message: String(error) };
}
