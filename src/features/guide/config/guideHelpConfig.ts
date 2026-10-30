import type { GuideChipRules } from "../domain/guideChips";
import type { GuideTopicId } from "./guideTopics";

// 상황 칩 순서(REQ-F-009 요구 7, 잠정). 기본 순서는 화면마다 4개 이상 둔다.
export const GUIDE_CHIP_RULES = {
  dartBlockedTopicId: "usage.dartBlocked",
  noNumbersTopicId: "usage.getNumbers",
  screenTopicIds: {
    intro: [
      "usage.throwDart",
      "usage.startPointDraw",
      "usage.numberPurpose",
      "concept.seoulEdition25",
    ],
    map: ["concept.theme", "usage.nearby", "usage.stamps", "usage.course"],
  },
} as const satisfies GuideChipRules<GuideTopicId>;
