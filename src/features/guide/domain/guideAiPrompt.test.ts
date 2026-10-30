import { describe, expect, test } from "vitest";

import { GUIDE_OWN_MESSAGES_KO } from "../config/guideMessages.ko";
import { GUIDE_TOPICS, GUIDE_TOPIC_IDS } from "../config/guideTopics";
import {
  buildGuideAiQuestionPrompt,
  buildGuideAiSystemPrompt,
  classifyGuideAiAnswer,
  createGuideAiResponseSchema,
  parseGuideAiTopicId,
} from "./guideAiPrompt";
import type { GuideSituation } from "./guideChips";
import { GUIDE_QUESTION_MAX_LENGTH } from "./guideKeywordSearch";

// 실제 주제 파일(REQ-F-008)로 만든 지시문을 확인한다.
const SYSTEM_PROMPT = buildGuideAiSystemPrompt(GUIDE_TOPICS);
const OWN_ANSWERS = Object.entries(GUIDE_OWN_MESSAGES_KO)
  .filter(([key]) => key.endsWith(".answer"))
  .map(([, answer]) => answer);
const INTRO_WITH_THREE_NUMBERS: GuideSituation = {
  screen: "intro",
  collectedNumberCount: 3,
  isDartBlockedRecently: false,
};

describe("buildGuideAiSystemPrompt", () => {
  test("모든 주제의 id·hint 줄과 '- other:' 줄이 있다", () => {
    const lines = SYSTEM_PROMPT.split("\n");

    for (const topic of GUIDE_TOPICS) {
      expect(lines.some((line) => line.startsWith(`- ${topic.id}: ${topic.hint}`))).toBe(true);
    }
    expect(lines.some((line) => line.startsWith("- other:"))).toBe(true);
  });

  test("주제 사전의 답 문장은 하나도 넣지 않는다", () => {
    expect(OWN_ANSWERS.length).toBeGreaterThan(0);
    for (const answer of OWN_ANSWERS) {
      expect(SYSTEM_PROMPT).not.toContain(answer);
    }
  });
});

describe("buildGuideAiQuestionPrompt", () => {
  test("질문은 앞 100자만 보낸다", () => {
    const question = "가".repeat(GUIDE_QUESTION_MAX_LENGTH) + "나".repeat(50);

    const prompt = buildGuideAiQuestionPrompt(question, null);

    expect(prompt).toContain("가".repeat(GUIDE_QUESTION_MAX_LENGTH));
    expect(prompt).not.toContain("나");
  });

  test("상황을 모르면 'Question:' 한 줄만 보낸다", () => {
    expect(buildGuideAiQuestionPrompt("스탬프 모으는 법", null)).toBe("Question: 스탬프 모으는 법");
  });

  test("인트로면 화면 줄에 모은 번호 수를 넣는다", () => {
    const [screenLine, questionLine] = buildGuideAiQuestionPrompt(
      "번호 어디서 받아",
      INTRO_WITH_THREE_NUMBERS
    ).split("\n");

    expect(screenLine).toMatch(/^Screen: /);
    expect(screenLine).toContain("Collected numbers: 3");
    expect(questionLine).toBe("Question: 번호 어디서 받아");
  });

  test("메인지도면 화면 줄만 넣고 번호 수는 넣지 않는다", () => {
    const prompt = buildGuideAiQuestionPrompt("코스 순서 바꾸기", { screen: "map" });
    const [screenLine, questionLine] = prompt.split("\n");

    expect(screenLine).toMatch(/^Screen: /);
    expect(prompt).not.toContain("Collected numbers");
    expect(questionLine).toBe("Question: 코스 순서 바꾸기");
  });
});

describe("createGuideAiResponseSchema", () => {
  test("주제 id 목록과 other 중 하나인 topic 하나만 받는다", () => {
    expect(createGuideAiResponseSchema(GUIDE_TOPIC_IDS)).toEqual({
      type: "object",
      properties: { topic: { type: "string", enum: [...GUIDE_TOPIC_IDS, "other"] } },
      required: ["topic"],
      additionalProperties: false,
    });
  });
});

describe("classifyGuideAiAnswer", () => {
  test.each([
    ["목록 안 id → topic", '{"topic":"usage.stamps"}', { kind: "topic", id: "usage.stamps" }],
    ['"other" → other', '{"topic":"other"}', { kind: "other" }],
    ["목록 밖 id → invalid", '{"topic":"usage.unknown"}', { kind: "invalid" }],
    ["깨진 JSON → invalid", "not json", { kind: "invalid" }],
    ["topic 없는 객체 → invalid", "{}", { kind: "invalid" }],
    ["null → invalid", "null", { kind: "invalid" }],
  ])("%s", (_name, raw, expected) => {
    expect(classifyGuideAiAnswer(raw, GUIDE_TOPIC_IDS)).toEqual(expected);
  });
});

describe("parseGuideAiTopicId", () => {
  test("목록에 있는 id면 그 id다", () => {
    expect(parseGuideAiTopicId('{"topic":"usage.stamps"}', GUIDE_TOPIC_IDS)).toBe("usage.stamps");
  });

  test.each([
    ['{"topic":"other"}'],
    ['{"topic":"usage.unknown"}'],
    ['{"topic":1}'],
    ["{}"],
    ["not json"],
    ["[]"],
    ["null"],
  ])("%s → null(검색어 찾기로)", (raw) => {
    expect(parseGuideAiTopicId(raw, GUIDE_TOPIC_IDS)).toBeNull();
  });
});
