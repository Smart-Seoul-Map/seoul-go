export const GUIDE_TOPIC_CATEGORIES = ["usage", "concept", "theme"] as const;

export type GuideTopicCategory = (typeof GUIDE_TOPIC_CATEGORIES)[number];

// 공식 문구를 아직 확인하지 못한 주제의 출처 표시(REQ-F-008 요구 12). 화면에는 보이지 않는다.
export const GUIDE_SOURCE_NEEDS_CHECK = "확인 필요";

export type GuideTopicSource = { title: string; url: string } | typeof GUIDE_SOURCE_NEEDS_CHECK;

export type GuideTopic = {
  id: string;
  category: GuideTopicCategory;
  question: `${string}.question`;
  answer: `${string}.answer`;
  hint: string;
  examples: readonly string[];
  keywords: readonly string[];
  source?: GuideTopicSource;
};
