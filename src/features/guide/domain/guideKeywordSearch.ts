export const GUIDE_QUESTION_MAX_LENGTH = 100;
export const GUIDE_SEARCH_RESULT_LIMIT = 3;

const NON_SEARCH_CHARACTERS = /[\s\p{P}\p{S}]/gu;
const EXAMPLE_TIER = { none: 0, contained: 1, exact: 2 } as const;

export type SearchableGuideTopic<Id extends string> = {
  id: Id;
  examples: readonly string[];
  keywords: readonly string[];
};

type GuideTopicMatch<Id extends string> = {
  id: Id;
  order: number;
  exampleTier: number;
  keywordScore: number;
};

// 공백·문장부호·기호를 지우고 소문자로 바꾼다. NFKC로 전각 글자(ＳＭＡＰ)도 맞춘다.
export function normalizeGuideText(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(NON_SEARCH_CHARACTERS, "");
}

// 입력 문장에 주제의 example·keyword가 들어 있는지로 순위를 매겨 위에서 3개 주제 id를 고른다.
// 순위: example과 같음 > example을 포함 > 포함한 keyword 글자 수 합 > 주제 파일 순서.
export function findGuideTopicIds<Id extends string>(
  question: string,
  topics: readonly SearchableGuideTopic<Id>[]
): Id[] {
  const normalizedQuestion = normalizeGuideText(question.slice(0, GUIDE_QUESTION_MAX_LENGTH));
  if (!normalizedQuestion) return [];

  return topics
    .map((topic, order) => scoreGuideTopic(normalizedQuestion, topic, order))
    .filter((match) => match.exampleTier > EXAMPLE_TIER.none || match.keywordScore > 0)
    .sort(compareGuideTopicMatches)
    .slice(0, GUIDE_SEARCH_RESULT_LIMIT)
    .map((match) => match.id);
}

function scoreGuideTopic<Id extends string>(
  normalizedQuestion: string,
  topic: SearchableGuideTopic<Id>,
  order: number
): GuideTopicMatch<Id> {
  const keywordScore = [...toNormalizedSet(topic.keywords)]
    .filter((keyword) => normalizedQuestion.includes(keyword))
    .reduce((sum, keyword) => sum + keyword.length, 0);

  return {
    id: topic.id,
    order,
    exampleTier: getExampleTier(normalizedQuestion, toNormalizedSet(topic.examples)),
    keywordScore,
  };
}

function getExampleTier(normalizedQuestion: string, examples: ReadonlySet<string>): number {
  if (examples.has(normalizedQuestion)) return EXAMPLE_TIER.exact;
  if ([...examples].some((example) => normalizedQuestion.includes(example))) {
    return EXAMPLE_TIER.contained;
  }

  return EXAMPLE_TIER.none;
}

// 정규화 뒤 같아지는 표기("S-MAP"·"smap", "소울 스팟"·"소울스팟")는 한 번만 센다.
function toNormalizedSet(texts: readonly string[]): ReadonlySet<string> {
  return new Set(texts.map(normalizeGuideText).filter(Boolean));
}

function compareGuideTopicMatches<Id extends string>(
  a: GuideTopicMatch<Id>,
  b: GuideTopicMatch<Id>
): number {
  return b.exampleTier - a.exampleTier || b.keywordScore - a.keywordScore || a.order - b.order;
}
