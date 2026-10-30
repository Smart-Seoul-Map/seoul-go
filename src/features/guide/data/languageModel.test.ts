import { afterEach, describe, expect, test, vi } from "vitest";

import {
  DESKTOP_CHROME_USER_AGENT_DATA,
  DESKTOP_EDGE_USER_AGENT_DATA,
  MOBILE_CHROME_USER_AGENT_DATA,
  createFakeLanguageModel,
  stubUserAgentData,
} from "../testing/fakeLanguageModel";
import { getLanguageModel, isDesktopChrome, readDownloadProgress } from "./languageModel";

afterEach(() => {
  vi.unstubAllGlobals();
  stubUserAgentData(undefined);
});

describe("isDesktopChrome", () => {
  test.each([
    ["데스크톱 크롬", DESKTOP_CHROME_USER_AGENT_DATA, true],
    ["데스크톱 엣지(같은 이름 API를 시험 중)", DESKTOP_EDGE_USER_AGENT_DATA, false],
    ["모바일 크롬", MOBILE_CHROME_USER_AGENT_DATA, false],
    ["brands가 빈 브라우저", { brands: [], mobile: false }, false],
    ["userAgentData가 없는 브라우저(파이어폭스·사파리)", undefined, false],
  ])("%s → %s", (_name, userAgentData, expected) => {
    stubUserAgentData(userAgentData);

    expect(isDesktopChrome()).toBe(expected);
  });
});

describe("getLanguageModel", () => {
  test("LanguageModel이 없으면 null이다", () => {
    expect(getLanguageModel()).toBeNull();
  });

  test("LanguageModel이 있으면 그 객체를 그대로 돌려준다", () => {
    const fake = createFakeLanguageModel();
    vi.stubGlobal("LanguageModel", fake.api);

    expect(getLanguageModel()).toBe(fake.api);
  });
});

describe("readDownloadProgress", () => {
  test("downloadprogress의 loaded(0~1)를 그대로 읽는다", () => {
    const event = Object.assign(new Event("downloadprogress"), { loaded: 0.42, total: 1 });

    expect(readDownloadProgress(event)).toBe(0.42);
  });

  test("loaded가 없으면 진행 정도를 모르는 것으로 null이다", () => {
    expect(readDownloadProgress(new Event("downloadprogress"))).toBeNull();
  });
});
