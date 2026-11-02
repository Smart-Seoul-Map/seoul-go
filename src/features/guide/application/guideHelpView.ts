import type { AnalyticsEvent } from "@shared/lib/analytics/analyticsEvents";

import { GUIDE_TOPICS, type GuideTopicId } from "../config/guideTopics";
import { findGuideTopicIds } from "../domain/guideKeywordSearch";

// via 종류의 정본은 분석 이벤트 타입이다(REQ-F-010에서 "ai"를 이 한 곳에만 더한다).
export type GuideTopicVia = Extract<AnalyticsEvent, { name: "guide_topic_shown" }>["via"];

export type GuideHelpView =
  | { kind: "home" }
  | { kind: "all" }
  | { kind: "unknown" }
  | { kind: "finding" } // REQ-F-010: AI가 주제를 고르는 중(AI 답 최대 5초, 준비 중이면 세션 대기 최대 15초 더)
  | {
      kind: "answer";
      topicId: GuideTopicId;
      via: GuideTopicVia;
      alternativeTopicIds: readonly GuideTopicId[];
    };

export type GuideHelpRequest =
  | { kind: "home" }
  | { kind: "all" }
  | { kind: "topic"; topicId: GuideTopicId; via: Exclude<GuideTopicVia, "keyword" | "ai"> }
  | { kind: "question"; question: string };

export function resolveGuideHelpRequest(request: GuideHelpRequest): GuideHelpView {
  switch (request.kind) {
    case "home":
      return { kind: "home" };
    case "all":
      return { kind: "all" };
    case "topic":
      return {
        kind: "answer",
        topicId: request.topicId,
        via: request.via,
        alternativeTopicIds: [],
      };
    case "question":
      return resolveGuideQuestion(request.question);
  }
}

// 입력 문장은 검색어 찾기로 고른다. 1위가 답, 2·3위는 '혹시 이거?'.
// REQ-F-010(AI)은 "other"·시간 초과 때 이 결과로 돌아온다.
export function resolveGuideQuestion(question: string): GuideHelpView {
  const [topicId, ...alternativeTopicIds] = findGuideTopicIds<GuideTopicId>(question, GUIDE_TOPICS);

  return topicId
    ? { kind: "answer", topicId, via: "keyword", alternativeTopicIds }
    : { kind: "unknown" };
}

// 이벤트에는 주제 id와 경로만 넣는다. 입력 문장은 view에 남지 않으므로 이벤트에도 들어갈 수 없다.
export function toGuideHelpEvent(view: GuideHelpView): AnalyticsEvent | null {
  if (view.kind === "answer") {
    return { name: "guide_topic_shown", topicId: view.topicId, via: view.via };
  }
  if (view.kind === "unknown") return { name: "guide_topic_other", via: "keyword" };

  return null;
}
