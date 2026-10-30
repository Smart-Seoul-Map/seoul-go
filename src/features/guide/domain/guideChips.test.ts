import { describe, expect, test } from "vitest";

import {
  GUIDE_CHIP_LIMIT,
  selectGuideChipTopicIds,
  type GuideChipRules,
  type GuideSituation,
} from "./guideChips";

const RULES: GuideChipRules<string> = {
  dartBlockedTopicId: "dartBlocked",
  noNumbersTopicId: "getNumbers",
  screenTopicIds: {
    intro: ["throwDart", "startPointDraw", "numberPurpose", "seoulEdition25", "introExtra"],
    map: ["theme", "nearby", "stamps", "course", "mapExtra"],
  },
};
// 기본 순서에 이미 있는 주제를 앞으로 세우는 경우.
const RULES_WITH_OVERLAP: GuideChipRules<string> = {
  ...RULES,
  screenTopicIds: {
    intro: ["throwDart", "getNumbers", "dartBlocked", "startPointDraw", "numberPurpose"],
    map: ["theme", "nearby", "stamps", "course"],
  },
};

function createIntroSituation(
  collectedNumberCount: number,
  isDartBlockedRecently: boolean
): GuideSituation {
  return { screen: "intro", collectedNumberCount, isDartBlockedRecently };
}

describe("selectGuideChipTopicIds", () => {
  test("인트로에서 모은 번호가 0개면 번호 받는 법을 맨 앞에 둔다", () => {
    expect(selectGuideChipTopicIds(createIntroSituation(0, false), RULES)).toEqual([
      "getNumbers",
      "throwDart",
      "startPointDraw",
      "numberPurpose",
    ]);
  });

  test("다트가 막힌 직후에는 다트 막힘을 번호 받는 법보다 앞에 둔다", () => {
    expect(selectGuideChipTopicIds(createIntroSituation(0, true), RULES)).toEqual([
      "dartBlocked",
      "getNumbers",
      "throwDart",
      "startPointDraw",
    ]);
  });

  test("인트로에서 번호가 있으면 화면 기본 순서를 따른다", () => {
    expect(selectGuideChipTopicIds(createIntroSituation(2, false), RULES)).toEqual([
      "throwDart",
      "startPointDraw",
      "numberPurpose",
      "seoulEdition25",
    ]);
  });

  test("메인지도는 번호·다트 규칙 없이 화면 기본 순서를 따른다", () => {
    const chips = selectGuideChipTopicIds({ screen: "map" }, RULES);

    expect(chips).toEqual(["theme", "nearby", "stamps", "course"]);
    expect(chips).not.toContain("getNumbers");
    expect(chips).not.toContain("dartBlocked");
  });

  test("앞으로 세운 주제가 기본 순서에도 있으면 한 번만 보여 준다", () => {
    expect(selectGuideChipTopicIds(createIntroSituation(0, true), RULES_WITH_OVERLAP)).toEqual([
      "dartBlocked",
      "getNumbers",
      "throwDart",
      "startPointDraw",
    ]);
  });

  test("어떤 상황에서도 칩은 4개를 넘지 않고 겹치지 않는다", () => {
    const situations: GuideSituation[] = [
      { screen: "map" },
      ...[0, 1, 4].flatMap((count) => [
        createIntroSituation(count, false),
        createIntroSituation(count, true),
      ]),
    ];

    expect(GUIDE_CHIP_LIMIT).toBe(4);
    for (const rules of [RULES, RULES_WITH_OVERLAP]) {
      for (const situation of situations) {
        const chips = selectGuideChipTopicIds(situation, rules);

        expect(chips.length).toBeLessThanOrEqual(GUIDE_CHIP_LIMIT);
        expect(new Set(chips).size).toBe(chips.length);
      }
    }
  });
});
