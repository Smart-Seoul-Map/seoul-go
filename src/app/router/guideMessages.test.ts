import { describe, expect, test } from "vitest";
import { ENTRY_ASSET_PLACES } from "@features/entry-exploration";
import { GUIDE_TOPICS } from "@features/guide";
import { LINKED_PLACE_THEME_IDS } from "@features/places";

import { GUIDE_MESSAGES_KO } from "./guideMessages";

const THEME_TOPIC_ID_PREFIX = "theme.";

describe("도움말 한국어 사전 합성", () => {
  test("'theme.' 주제 id가 placeThemeConfig의 연계 테마 ID와 하나씩 맞는다", () => {
    const themeIds = GUIDE_TOPICS.map((topic) => topic.id)
      .filter((id) => id.startsWith(THEME_TOPIC_ID_PREFIX))
      .map((id) => id.slice(THEME_TOPIC_ID_PREFIX.length));

    expect(themeIds.sort()).toEqual([...LINKED_PLACE_THEME_IDS].sort());
  });

  test("모든 주제의 question·answer 키가 사전에 있고 문구가 비어 있지 않다", () => {
    const topicMessageKeys = GUIDE_TOPICS.flatMap((topic) => [topic.question, topic.answer]);

    expect(Object.keys(GUIDE_MESSAGES_KO).sort()).toEqual([...topicMessageKeys].sort());
    for (const key of topicMessageKeys) {
      expect(GUIDE_MESSAGES_KO[key].trim(), key).not.toBe("");
    }
  });

  test("서울물빛나루·한옥체험·서울마음편의점 답은 인트로 설정 문구를 그대로 쓴다", () => {
    expect(GUIDE_MESSAGES_KO["theme.1777251935025.answer"]).toBe(
      ENTRY_ASSET_PLACES.waterfront.description
    );
    expect(GUIDE_MESSAGES_KO["asset.hanok.answer"]).toBe(ENTRY_ASSET_PLACES.hanok.description);
    expect(GUIDE_MESSAGES_KO["asset.store.answer"]).toBe(ENTRY_ASSET_PLACES.store.description);
  });
});
