import { describe, expect, test } from "vitest";

import {
  GUIDE_QUESTION_MAX_LENGTH,
  GUIDE_SEARCH_RESULT_LIMIT,
  findGuideTopicIds,
  normalizeGuideText,
  type SearchableGuideTopic,
} from "./guideKeywordSearch";

function createTopic(
  id: string,
  examples: string[],
  keywords: string[]
): SearchableGuideTopic<string> {
  return { id, examples, keywords };
}

describe("normalizeGuideText", () => {
  test.each([
    ["S-MAP이 뭐예요?", "smap이뭐예요"],
    [" 번호, 어떻게 받아?! ", "번호어떻게받아"],
    ["ＳＭＡＰ", "smap"],
  ])("'%s'를 '%s'로 바꾼다(공백·문장부호·기호 제거, 소문자, 전각 → 반각)", (text, expected) => {
    expect(normalizeGuideText(text)).toBe(expected);
  });
});

describe("findGuideTopicIds", () => {
  test("example과 같은 주제가 keyword를 더 많이 포함한 주제보다 앞선다", () => {
    const topics = [
      createTopic("keywords", ["다른 예시"], ["다트", "안 돼", "다트가"]),
      createTopic("example", ["다트가 안 돼"], ["없는 말"]),
    ];

    expect(findGuideTopicIds("다트가 안 돼", topics)).toEqual(["example", "keywords"]);
  });

  test("example을 포함한 주제가 keyword만 포함한 주제보다 앞선다", () => {
    const topics = [
      createTopic("keywords", ["다른 예시"], ["다트", "안 돼", "다트가"]),
      createTopic("example", ["다트가 안 돼"], ["없는 말"]),
    ];

    expect(findGuideTopicIds("근데 다트가 안 돼 왜 그래?", topics)).toEqual([
      "example",
      "keywords",
    ]);
  });

  test("example과 같은 주제가 example을 포함하기만 한 주제보다 앞선다", () => {
    const topics = [
      createTopic("contained", ["다트가 안 돼"], []),
      createTopic("exact", ["다트가 안 돼요"], []),
    ];

    expect(findGuideTopicIds("다트가 안 돼요", topics)).toEqual(["exact", "contained"]);
  });

  test("keyword만 맞으면 포함한 keyword 글자 수 합으로 줄 세우고, 같으면 주제 순서를 따른다", () => {
    const topics = [
      createTopic("course", [], ["코스"]),
      createTopic("stampsAndAdd", [], ["스탬프", "담기"]),
      createTopic("courseAgain", [], ["코스"]),
      createTopic("unrelated", [], ["근처"]),
    ];

    expect(findGuideTopicIds("스탬프 코스 담기", topics)).toEqual([
      "stampsAndAdd",
      "course",
      "courseAgain",
    ]);
  });

  test("결과는 최대 3개다", () => {
    const topics = ["first", "second", "third", "fourth"].map((id) =>
      createTopic(id, [], ["코스"])
    );

    expect(GUIDE_SEARCH_RESULT_LIMIT).toBe(3);
    expect(findGuideTopicIds("코스", topics)).toEqual(["first", "second", "third"]);
  });

  test.each(["", "   ", "?! ... ~"])(
    "빈 문장이나 문장부호만 있는 문장 '%s'는 결과가 없다",
    (question) => {
      const topics = [createTopic("course", ["코스 순서"], ["코스"])];

      expect(findGuideTopicIds(question, topics)).toEqual([]);
    }
  );

  test("앞 100자만 본다", () => {
    const topics = [createTopic("stamps", [], ["스탬프"])];
    const filler = "가";

    expect(GUIDE_QUESTION_MAX_LENGTH).toBe(100);
    expect(findGuideTopicIds(filler.repeat(GUIDE_QUESTION_MAX_LENGTH) + "스탬프", topics)).toEqual(
      []
    );
    expect(
      findGuideTopicIds(
        filler.repeat(GUIDE_QUESTION_MAX_LENGTH - "스탬프".length) + "스탬프",
        topics
      )
    ).toEqual(["stamps"]);
  });

  test("정규화 뒤 같아지는 keyword는 한 번만 센다", () => {
    const topics = [
      createTopic("duplicated", [], ["S-MAP", "smap", "ＳＭＡＰ"]),
      createTopic("single", [], ["smap이 뭐"]),
    ];

    // 한 번만 세면 4점 < 6점, 세 번 세면 12점 > 6점이다.
    expect(findGuideTopicIds("SMAP이 뭐야", topics)).toEqual(["single", "duplicated"]);
  });
});
