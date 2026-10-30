import { describe, expect, test } from "vitest";

import {
  GUIDE_SOURCE_NEEDS_CHECK,
  GUIDE_TOPIC_CATEGORIES,
  type GuideTopic,
} from "../domain/guideTopic";
import { GUIDE_EXTERNAL_MESSAGE_KEYS, GUIDE_OWN_MESSAGES_KO } from "./guideMessages.ko";
import { GUIDE_TOPICS } from "./guideTopics";

const topics: readonly GuideTopic[] = GUIDE_TOPICS;
const ownMessages: Readonly<Partial<Record<string, string>>> = GUIDE_OWN_MESSAGES_KO;
const ownMessageKeys = Object.keys(GUIDE_OWN_MESSAGES_KO);
const externalMessageKeys: readonly string[] = GUIDE_EXTERNAL_MESSAGE_KEYS;
const topicMessageKeys: readonly string[] = topics.flatMap((topic) => [
  topic.question,
  topic.answer,
]);

describe("도움말 주제 파일", () => {
  test("주제 id가 겹치지 않는다", () => {
    const ids = topics.map((topic) => topic.id);

    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  test("필수 칸(id·category·question·answer·hint·examples·keywords)이 비어 있지 않다", () => {
    for (const topic of topics) {
      expect(topic.id.trim(), "id").not.toBe("");
      expect(GUIDE_TOPIC_CATEGORIES, `${topic.id} category`).toContain(topic.category);
      expect(topic.question.trim(), `${topic.id} question`).not.toBe("");
      expect(topic.answer.trim(), `${topic.id} answer`).not.toBe("");
      expect(topic.hint.trim(), `${topic.id} hint`).not.toBe("");
      expect(topic.examples.length, `${topic.id} examples`).toBeGreaterThan(0);
      expect(topic.keywords.length, `${topic.id} keywords`).toBeGreaterThan(0);
      for (const text of [...topic.examples, ...topic.keywords]) {
        expect(text.trim(), `${topic.id} examples·keywords`).not.toBe("");
      }
    }
  });

  test("주제마다 examples가 3개 이상이다", () => {
    for (const topic of topics) {
      expect(topic.examples.length, topic.id).toBeGreaterThanOrEqual(3);
    }
  });

  test("서로 다른 주제가 같은 keyword를 갖지 않는다(공백·문장부호·대소문자 무시)", () => {
    const keywordOwners = new Map<string, string>();
    const duplicates: string[] = [];

    for (const topic of topics) {
      for (const keyword of topic.keywords) {
        const normalized = keyword.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
        const owner = keywordOwners.get(normalized);
        if (owner && owner !== topic.id) duplicates.push(`${keyword}: ${owner}, ${topic.id}`);
        keywordOwners.set(normalized, topic.id);
      }
    }

    expect(duplicates).toEqual([]);
  });

  test("개념 주제마다 source가 있거나 '확인 필요' 표시가 있다", () => {
    const conceptTopics = topics.filter((topic) => topic.category === "concept");

    expect(conceptTopics.length).toBeGreaterThan(0);
    for (const topic of conceptTopics) {
      expect(topic.source, topic.id).toBeDefined();
      if (typeof topic.source === "object") {
        expect(topic.source.title.trim(), `${topic.id} source.title`).not.toBe("");
        expect(topic.source.url, `${topic.id} source.url`).toMatch(/^https?:\/\//);
      } else {
        expect(topic.source, topic.id).toBe(GUIDE_SOURCE_NEEDS_CHECK);
      }
    }
  });

  test("question·answer 키는 '<주제 id>.question'·'<주제 id>.answer' 형식이다", () => {
    for (const topic of topics) {
      expect(topic.question).toBe(`${topic.id}.question`);
      expect(topic.answer).toBe(`${topic.id}.answer`);
    }
  });

  test("모든 question·answer 키가 한국어 사전(자체 문구 또는 외부 문구 키)에 있다", () => {
    const missingKeys = topicMessageKeys.filter(
      (key) => !Object.hasOwn(GUIDE_OWN_MESSAGES_KO, key) && !externalMessageKeys.includes(key)
    );

    expect(missingKeys).toEqual([]);
  });

  test("자체 사전에는 주제가 쓰는 키만 있고, 외부 문구 키는 두 벌로 두지 않는다", () => {
    expect(ownMessageKeys.filter((key) => !topicMessageKeys.includes(key))).toEqual([]);
    expect(externalMessageKeys.filter((key) => !topicMessageKeys.includes(key))).toEqual([]);
    expect(ownMessageKeys.filter((key) => externalMessageKeys.includes(key))).toEqual([]);
  });

  test("hint에 같은 주제의 답 문장을 넣지 않는다", () => {
    for (const topic of topics) {
      // 외부 문구 키의 답은 app 합성본에서만 알 수 있어 자체 문구만 본다.
      const answer = ownMessages[topic.answer];
      if (answer === undefined) continue;

      const answerSentences = answer
        .split(/(?<=[.!?])\s+/)
        .map((sentence) => sentence.trim())
        .filter((sentence) => sentence !== "");
      for (const sentence of answerSentences) {
        expect(topic.hint.includes(sentence), `${topic.id}: ${sentence}`).toBe(false);
      }
    }
  });
});
