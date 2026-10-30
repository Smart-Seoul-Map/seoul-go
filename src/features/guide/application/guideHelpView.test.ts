import { describe, expect, test } from "vitest";

import { GUIDE_CHIP_RULES } from "../config/guideHelpConfig";
import { GUIDE_OWN_MESSAGES_KO } from "../config/guideMessages.ko";
import {
  GUIDE_TOPICS,
  GUIDE_TOPIC_IDS,
  getGuideTopic,
  type GuideTopicId,
} from "../config/guideTopics";
import {
  GUIDE_CHIP_LIMIT,
  selectGuideChipTopicIds,
  type GuideSituation,
} from "../domain/guideChips";
import { normalizeGuideText } from "../domain/guideKeywordSearch";
import type { GuideTopic } from "../domain/guideTopic";
import { resolveGuideHelpRequest, resolveGuideQuestion, toGuideHelpEvent } from "./guideHelpView";

// 실제 주제 파일(REQ-F-008)로 확인한다.
const topics: readonly GuideTopic[] = GUIDE_TOPICS;
const ownMessages: Readonly<Partial<Record<string, string>>> = GUIDE_OWN_MESSAGES_KO;
const EXAMPLE_CASES = topics.flatMap((topic) =>
  topic.examples.map((example): [string, string] => [topic.id, example])
);
const UNRELATED_QUESTIONS = ["오늘 점심 뭐 먹지", "날씨 알려줘", "몇 시에 열어요?"];
const SECRET_QUESTION = "다트가 안 돼 비밀문장Q7";

function getFirstChipQuestion(situation: GuideSituation): string | undefined {
  const [firstTopicId] = selectGuideChipTopicIds<GuideTopicId>(situation, GUIDE_CHIP_RULES);

  return ownMessages[getGuideTopic(firstTopicId).question];
}

describe("resolveGuideQuestion (검색어 찾기)", () => {
  test.each(EXAMPLE_CASES)(
    "%s 주제의 example '%s'는 자기 주제를 1위 답으로 연다",
    (topicId, example) => {
      expect(resolveGuideQuestion(example)).toMatchObject({
        kind: "answer",
        topicId,
        via: "keyword",
      });
    }
  );

  test("정규화한 example이 주제끼리 겹치지 않는다", () => {
    const exampleOwners = new Map<string, string>();
    const duplicates: string[] = [];

    for (const [topicId, example] of EXAMPLE_CASES) {
      const normalized = normalizeGuideText(example);
      const owner = exampleOwners.get(normalized);
      if (owner && owner !== topicId) duplicates.push(`${example}: ${owner}, ${topicId}`);
      exampleOwners.set(normalized, topicId);
    }

    expect(duplicates).toEqual([]);
  });

  test.each(UNRELATED_QUESTIONS)("관계없는 문장 '%s'에는 모름 안내를 보여 준다", (question) => {
    expect(resolveGuideQuestion(question)).toEqual({ kind: "unknown" });
  });

  test("'혹시 이거?'는 1위를 뺀 2·3위만, 최대 2개다", () => {
    // 스탬프·코스·근처·테마 keyword가 모두 걸리는 문장. 가장 긴 keyword(스탬프)가 1위다.
    const view = resolveGuideQuestion("스탬프 코스 근처 테마");

    expect(view.kind).toBe("answer");
    if (view.kind !== "answer") return;
    expect(view.topicId).toBe("usage.stamps");
    expect(view.alternativeTopicIds).toHaveLength(2);
    expect(view.alternativeTopicIds).not.toContain(view.topicId);
  });

  test("모든 example에서 '혹시 이거?'는 2개를 넘지 않고 1위와 겹치지 않는다", () => {
    for (const [, example] of EXAMPLE_CASES) {
      const view = resolveGuideQuestion(example);
      if (view.kind !== "answer") continue;

      expect(view.alternativeTopicIds.length, example).toBeLessThanOrEqual(2);
      expect(view.alternativeTopicIds, example).not.toContain(view.topicId);
    }
  });
});

describe("resolveGuideHelpRequest", () => {
  test.each(["chip", "questionMark"] as const)(
    "주제 요청은 via %s를 그대로 담고 '혹시 이거?'가 없다",
    (via) => {
      expect(
        resolveGuideHelpRequest({ kind: "topic", topicId: "concept.seoulEdition25", via })
      ).toEqual({
        kind: "answer",
        topicId: "concept.seoulEdition25",
        via,
        alternativeTopicIds: [],
      });
    }
  );

  test("처음 화면·전체 보기 요청은 그 화면으로, 문장 요청은 검색어 찾기 결과로 바꾼다", () => {
    expect(resolveGuideHelpRequest({ kind: "home" })).toEqual({ kind: "home" });
    expect(resolveGuideHelpRequest({ kind: "all" })).toEqual({ kind: "all" });
    expect(resolveGuideHelpRequest({ kind: "question", question: SECRET_QUESTION })).toEqual(
      resolveGuideQuestion(SECRET_QUESTION)
    );
  });
});

describe("toGuideHelpEvent", () => {
  test("답을 보여 주면 guide_topic_shown에 주제 id와 경로만 담는다", () => {
    expect(
      toGuideHelpEvent({
        kind: "answer",
        topicId: "usage.dartBlocked",
        via: "keyword",
        alternativeTopicIds: ["usage.throwDart"],
      })
    ).toStrictEqual({ name: "guide_topic_shown", topicId: "usage.dartBlocked", via: "keyword" });
  });

  test("모름 안내를 보여 주면 guide_topic_other에 경로만 담는다", () => {
    expect(toGuideHelpEvent({ kind: "unknown" })).toStrictEqual({
      name: "guide_topic_other",
      via: "keyword",
    });
  });

  test("처음 화면·전체 보기는 이벤트를 남기지 않는다", () => {
    expect(toGuideHelpEvent({ kind: "home" })).toBeNull();
    expect(toGuideHelpEvent({ kind: "all" })).toBeNull();
  });

  test("입력 문장으로 만든 이벤트에 원문이 들어가지 않는다", () => {
    const event = toGuideHelpEvent(resolveGuideQuestion(SECRET_QUESTION));
    const serialized = JSON.stringify(event);

    expect(event).toStrictEqual({
      name: "guide_topic_shown",
      topicId: "usage.dartBlocked",
      via: "keyword",
    });
    expect(serialized).not.toContain("비밀문장");
    expect(serialized).not.toContain(normalizeGuideText(SECRET_QUESTION));
  });
});

describe("상황 칩 규칙(GUIDE_CHIP_RULES)", () => {
  test("규칙의 주제 id가 모두 주제 파일에 있고 화면마다 기본 칩이 4개 이상이다", () => {
    const ruleTopicIds = [
      GUIDE_CHIP_RULES.dartBlockedTopicId,
      GUIDE_CHIP_RULES.noNumbersTopicId,
      ...GUIDE_CHIP_RULES.screenTopicIds.intro,
      ...GUIDE_CHIP_RULES.screenTopicIds.map,
    ];

    expect(ruleTopicIds.filter((topicId) => !GUIDE_TOPIC_IDS.includes(topicId))).toEqual([]);
    expect(GUIDE_CHIP_RULES.screenTopicIds.intro.length).toBeGreaterThanOrEqual(GUIDE_CHIP_LIMIT);
    expect(GUIDE_CHIP_RULES.screenTopicIds.map.length).toBeGreaterThanOrEqual(GUIDE_CHIP_LIMIT);
  });

  test("인트로에서 번호가 0개면 첫 칩은 '번호는 어떻게 받나요?'다", () => {
    expect(
      getFirstChipQuestion({
        screen: "intro",
        collectedNumberCount: 0,
        isDartBlockedRecently: false,
      })
    ).toBe("번호는 어떻게 받나요?");
  });

  test("다트가 막힌 직후에는 첫 칩이 '다트가 안 돼요'다", () => {
    expect(
      getFirstChipQuestion({
        screen: "intro",
        collectedNumberCount: 0,
        isDartBlockedRecently: true,
      })
    ).toBe("다트가 안 돼요");
  });

  test("메인지도는 테마·근처 추천·스탬프 칩을 먼저 보여 준다", () => {
    expect(
      selectGuideChipTopicIds<GuideTopicId>({ screen: "map" }, GUIDE_CHIP_RULES).slice(0, 3)
    ).toEqual(["concept.theme", "usage.nearby", "usage.stamps"]);
  });
});
