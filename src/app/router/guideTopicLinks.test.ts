import { describe, expect, test } from "vitest";
import { APP_MESSAGES_EN } from "@app/i18n/appMessages.en";
import { GUIDE_TOPIC_IDS } from "@features/guide";
import { LINKED_PLACE_THEME_IDS, SEOUL_EDITION25_THEME_ID } from "@features/places";

import {
  SEOUL_EDITION25_GUIDE_TOPIC_ID,
  findThemeGuideTopicId,
  getThemeHelpLabel,
} from "./guideTopicLinks";

describe("테마 배지 '?'와 도움말 주제 연결", () => {
  test.each(LINKED_PLACE_THEME_IDS)(
    "연계 테마 %s의 '?'는 theme.<테마 ID> 주제를 연다",
    (themeId) => {
      const topicId = findThemeGuideTopicId(themeId);

      expect(topicId).toBe(`theme.${themeId}`);
      expect(GUIDE_TOPIC_IDS).toContain(topicId);
    }
  );

  test("서울에디션25 배지의 '?'는 서울에디션25 개념 주제를 연다", () => {
    expect(SEOUL_EDITION25_GUIDE_TOPIC_ID).toBe("concept.seoulEdition25");
    expect(findThemeGuideTopicId(SEOUL_EDITION25_THEME_ID)).toBe(SEOUL_EDITION25_GUIDE_TOPIC_ID);
    expect(GUIDE_TOPIC_IDS).toContain(SEOUL_EDITION25_GUIDE_TOPIC_ID);
  });

  test.each(["unknown-theme", "", "theme.100032", "hanok"])(
    "주제가 없는 테마 ID '%s'는 null이라 '?'를 그리지 않는다",
    (themeId) => {
      expect(findThemeGuideTopicId(themeId)).toBeNull();
    }
  );

  test("'?' 버튼 이름은 '<테마 이름> 도움말'이다", () => {
    expect(getThemeHelpLabel("서울 미래유산")).toBe("서울 미래유산 도움말");
  });

  test("영어 화면의 '?' 버튼 이름은 영어 사전 문구로 만든다", () => {
    expect(getThemeHelpLabel("Seoul Future Heritage", "ko")).toBe("Seoul Future Heritage 도움말");
    expect(getThemeHelpLabel("Seoul Future Heritage", "en")).toBe(
      APP_MESSAGES_EN.themeHelp("Seoul Future Heritage")
    );
    expect(getThemeHelpLabel("Seoul Future Heritage", "en")).toContain("Seoul Future Heritage");
  });
});
