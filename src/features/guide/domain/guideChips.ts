export const GUIDE_CHIP_LIMIT = 4;

export type GuideSituation =
  | { screen: "intro"; collectedNumberCount: number; isDartBlockedRecently: boolean }
  | { screen: "map" };

export type GuideScreen = GuideSituation["screen"];

export type GuideChipRules<Id extends string> = {
  dartBlockedTopicId: Id;
  noNumbersTopicId: Id;
  screenTopicIds: Readonly<Record<GuideScreen, readonly Id[]>>;
};

// 인트로: 다트가 막힌 직후 → 번호 0개 순으로 앞에 세우고, 나머지는 화면별 기본 순서. 겹치면 한 번만, 최대 4개.
export function selectGuideChipTopicIds<Id extends string>(
  situation: GuideSituation,
  rules: GuideChipRules<Id>
): Id[] {
  const leadingTopicIds =
    situation.screen === "intro" ? selectIntroLeadingTopicIds(situation, rules) : [];
  const topicIds = [...leadingTopicIds, ...rules.screenTopicIds[situation.screen]];

  return [...new Set(topicIds)].slice(0, GUIDE_CHIP_LIMIT);
}

function selectIntroLeadingTopicIds<Id extends string>(
  situation: Extract<GuideSituation, { screen: "intro" }>,
  rules: GuideChipRules<Id>
): Id[] {
  return [
    ...(situation.isDartBlockedRecently ? [rules.dartBlockedTopicId] : []),
    ...(situation.collectedNumberCount === 0 ? [rules.noNumbersTopicId] : []),
  ];
}
