import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { localeStore } from "@shared/lib/i18n/localeStore";

import { createGuideAiController, type GuideAiController } from "../application/guideAiController";
import { useGuideHelp } from "../application/useGuideHelp";
import { GUIDE_HELP_MESSAGES_EN } from "../config/guideHelpMessages.en";
import { GUIDE_HELP_MESSAGES_KO } from "../config/guideHelpMessages.ko";
import { createGuideMessagesEn } from "../config/guideMessages.en";
import { createGuideMessagesKo, type GuideMessages } from "../config/guideMessages.ko";
import { GUIDE_TOPICS } from "../config/guideTopics";
import type { GuideSituation } from "../domain/guideChips";
import { GUIDE_QUESTION_MAX_LENGTH } from "../domain/guideKeywordSearch";
import {
  DESKTOP_CHROME_USER_AGENT_DATA,
  DESKTOP_EDGE_USER_AGENT_DATA,
  MOBILE_CHROME_USER_AGENT_DATA,
  createFakeLanguageModel,
  flushPromises,
  stubUserAgentData,
  type FakeLanguageModelOptions,
} from "../testing/fakeLanguageModel";
import { GuideHelpButton } from "./GuideHelpButton";
import { GuideHelpEntry } from "./GuideHelpEntry";
import { GuideHelpPanel } from "./GuideHelpPanel";

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));
vi.mock("@shared/lib/analytics/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@shared/lib/analytics/analytics")>()),
  track: trackMock,
}));

// 외부 문구 키는 app이 다른 feature 설정으로 채운다. feature 테스트는 @app을 쓰지 않으므로 가짜 문구를 넣는다.
const MESSAGES = createGuideMessagesKo({
  "theme.1777251935025.answer": "테스트용 서울물빛나루 답",
  "asset.hanok.answer": "테스트용 한옥체험 답",
  "asset.store.answer": "테스트용 서울마음편의점 답",
});
const INTRO_WITHOUT_NUMBERS: GuideSituation = {
  screen: "intro",
  collectedNumberCount: 0,
  isDartBlockedRecently: false,
};
const SEOUL_EDITION25_HELP_LABEL = "서울에디션25 도움말";
const AI_MESSAGES = GUIDE_HELP_MESSAGES_KO.ai;

type GuideHelpHarnessProps = {
  situation: GuideSituation;
  aiController: GuideAiController;
  messages?: GuideMessages;
};

// 앱의 연결과 같은 모양: 입구·"?"·패널이 한 useGuideHelp를 함께 쓴다.
// 앱은 페이지에 하나인 AI 컨트롤러를 쓰지만, 테스트는 render마다 새 컨트롤러를 넣는다(새로고침과 같다).
function GuideHelpHarness({
  situation,
  aiController,
  messages = MESSAGES,
}: GuideHelpHarnessProps): ReactElement {
  const help = useGuideHelp({ aiController });

  return (
    <>
      <div data-testid="scene">장면</div>
      <GuideHelpEntry
        onOpen={() => help.show({ kind: "home" })}
        onAsk={(question) => help.show({ kind: "question", question })}
      />
      <GuideHelpButton
        ariaLabel={SEOUL_EDITION25_HELP_LABEL}
        onClick={() =>
          help.show({ kind: "topic", topicId: "concept.seoulEdition25", via: "questionMark" })
        }
      />
      <GuideHelpPanel help={help} messages={messages} situation={situation} />
    </>
  );
}

function openHelpPanel(situation: GuideSituation = INTRO_WITHOUT_NUMBERS): HTMLElement {
  render(<GuideHelpHarness situation={situation} aiController={createGuideAiController()} />);
  fireEvent.click(screen.getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.openButton }));

  return screen.getByRole("dialog", { name: GUIDE_HELP_MESSAGES_KO.panelTitle });
}

// 패널을 열면 AI 상태를 확인한다(요구 1). 가짜 API의 응답까지 기다린 뒤 패널을 돌려준다.
async function openHelpPanelWithAi(options: FakeLanguageModelOptions = {}) {
  const fake = createFakeLanguageModel(options);
  vi.stubGlobal("LanguageModel", fake.api);
  const panel = openHelpPanel();
  await act(flushPromises);

  return { fake, panel };
}

function expectNoAiUi(panel: HTMLElement): void {
  expect(within(panel).queryByRole("button", { name: AI_MESSAGES.accept })).not.toBeInTheDocument();
  expect(within(panel).queryByRole("button", { name: AI_MESSAGES.turnOn })).not.toBeInTheDocument();
  expect(within(panel).queryByRole("progressbar")).not.toBeInTheDocument();
}

function getChipNames(panel: HTMLElement): string[] {
  return within(panel)
    .getAllByRole("list")
    .flatMap((list) => within(list).getAllByRole("button"))
    .map((chip) => chip.textContent ?? "");
}

function askInPanel(panel: HTMLElement, question: string): void {
  fireEvent.change(
    within(panel).getByRole("textbox", { name: GUIDE_HELP_MESSAGES_KO.inputLabel }),
    { target: { value: question } }
  );
  fireEvent.click(within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.submit }));
}

afterEach(() => {
  cleanup();
  trackMock.mockClear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  stubUserAgentData(undefined);
  localStorage.clear();
});

describe("GuideHelpPanel", () => {
  // AI가 꺼진 패널을 확인한다. 로컬 .env의 VITE_GUIDE_AI_ENABLED가 결과를 바꾸지 않게 꺼짐을 명시한다.
  beforeEach(() => {
    vi.stubEnv("VITE_GUIDE_AI_ENABLED", "false");
  });

  test("인트로에서 번호가 0개면 첫 칩이 '번호는 어떻게 받나요?'이고 칩은 4개를 넘지 않는다", () => {
    const panel = openHelpPanel();
    const chips = getChipNames(panel);

    expect(panel).not.toHaveAttribute("aria-modal");
    expect(chips[0]).toBe("번호는 어떻게 받나요?");
    expect(chips.length).toBeLessThanOrEqual(4);
    expect(
      within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.showAll })
    ).toBeVisible();
    expect(trackMock).not.toHaveBeenCalled();
  });

  test("다트가 막힌 직후에는 첫 칩이 '다트가 안 돼요'다", () => {
    const panel = openHelpPanel({
      screen: "intro",
      collectedNumberCount: 0,
      isDartBlockedRecently: true,
    });

    expect(getChipNames(panel)[0]).toBe("다트가 안 돼요");
  });

  test("'전체 보기'는 사용법·개념·테마로 나눠 모든 주제를 보여 준다", () => {
    const panel = openHelpPanel();

    fireEvent.click(within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.showAll }));

    expect(
      within(panel)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual(["사용법", "개념", "테마"]);
    const chips = getChipNames(panel);
    expect(chips).toHaveLength(GUIDE_TOPICS.length);
    expect([...chips].sort()).toEqual(GUIDE_TOPICS.map((topic) => MESSAGES[topic.question]).sort());
    expect(
      within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.showHome })
    ).toBeVisible();
  });

  test("칩을 누르면 그 주제의 질문과 사전의 답 문구를 그대로 보여 준다", () => {
    const panel = openHelpPanel();

    fireEvent.click(within(panel).getByRole("button", { name: "번호는 어떻게 받나요?" }));

    expect(
      within(panel).getByRole("heading", { level: 3, name: MESSAGES["usage.getNumbers.question"] })
    ).toBeVisible();
    expect(within(panel).getByText(MESSAGES["usage.getNumbers.answer"])).toBeVisible();
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_shown",
      topicId: "usage.getNumbers",
      via: "chip",
    });
  });

  test("외부 문구 키의 답은 넘겨받은 사전 문구로 보여 준다", () => {
    const panel = openHelpPanel();

    fireEvent.click(within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.showAll }));
    fireEvent.click(within(panel).getByRole("button", { name: MESSAGES["asset.hanok.question"] }));

    expect(within(panel).getByText("테스트용 한옥체험 답")).toBeVisible();
  });

  test("패널 입력창에 관계없는 문장을 보내면 모름 안내와 상황 칩을 보여 주고 문장은 다시 보여 주지 않는다", () => {
    const panel = openHelpPanel();

    askInPanel(panel, "오늘 점심 뭐 먹지");

    expect(within(panel).getByText(GUIDE_HELP_MESSAGES_KO.unknown)).toBeVisible();
    expect(getChipNames(panel)[0]).toBe("번호는 어떻게 받나요?");
    expect(panel).not.toHaveTextContent("오늘 점심");
    expect(
      within(panel).getByRole("textbox", { name: GUIDE_HELP_MESSAGES_KO.inputLabel })
    ).toHaveValue("");
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_other",
      via: "keyword",
    });
  });

  test("입력 문장의 2·3위 주제는 '혹시 이거?' 칩으로 보여 준다", () => {
    const panel = openHelpPanel();

    askInPanel(panel, "스탬프 코스 근처");

    expect(
      within(panel).getByRole("heading", { level: 3, name: MESSAGES["usage.stamps.question"] })
    ).toBeVisible();
    expect(within(panel).getByText(GUIDE_HELP_MESSAGES_KO.alternativesTitle)).toBeVisible();
    expect(getChipNames(panel)).toEqual([
      MESSAGES["usage.course.question"],
      MESSAGES["usage.nearby.question"],
    ]);
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_shown",
      topicId: "usage.stamps",
      via: "keyword",
    });
  });

  test("닫기 버튼으로 닫는다", () => {
    const panel = openHelpPanel();

    fireEvent.click(within(panel).getByRole("button", { name: "닫기" }));

    expect(panel).toHaveAttribute("data-state", "closed");
  });

  test("Esc로 닫는다", () => {
    const panel = openHelpPanel();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(panel).toHaveAttribute("data-state", "closed");
  });

  test("패널 밖을 누르면 닫고, 패널 안이나 입구·'?'를 누를 때는 열어 둔다", () => {
    const panel = openHelpPanel();

    fireEvent.pointerDown(
      within(panel).getByRole("heading", { level: 2, name: GUIDE_HELP_MESSAGES_KO.panelTitle })
    );
    fireEvent.pointerDown(screen.getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.openButton }));
    fireEvent.pointerDown(screen.getByRole("button", { name: SEOUL_EDITION25_HELP_LABEL }));
    expect(panel).toHaveAttribute("data-state", "open");

    fireEvent.pointerDown(screen.getByTestId("scene"));

    expect(panel).toHaveAttribute("data-state", "closed");
  });

  test("열린 패널에서 '?'를 누르면 닫히지 않고 그 주제의 답으로 바뀐다", () => {
    const panel = openHelpPanel();
    const questionMark = screen.getByRole("button", { name: SEOUL_EDITION25_HELP_LABEL });

    fireEvent.pointerDown(questionMark);
    fireEvent.click(questionMark);

    expect(panel).toHaveAttribute("data-state", "open");
    expect(
      within(panel).getByRole("heading", {
        level: 3,
        name: MESSAGES["concept.seoulEdition25.question"],
      })
    ).toBeVisible();
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "guide_topic_shown",
      topicId: "concept.seoulEdition25",
      via: "questionMark",
    });
  });

  test("입력창은 100자까지만 받고 공백만 있으면 보낼 수 없다", () => {
    const panel = openHelpPanel();
    const input = within(panel).getByRole("textbox", { name: GUIDE_HELP_MESSAGES_KO.inputLabel });

    expect(input).toHaveAttribute("maxlength", String(GUIDE_QUESTION_MAX_LENGTH));
    fireEvent.change(input, { target: { value: "   " } });

    expect(
      within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.submit })
    ).toBeDisabled();
  });
});

describe("GuideHelpPanel 영어 화면(REQ-F-011)", () => {
  // 외부 문구 키는 app이 채운다. feature 테스트는 가짜 영어 문구를 넣는다.
  const EN_MESSAGES = createGuideMessagesEn({
    "theme.1777251935025.answer": "Test answer for Seoul Mulbit Naru",
    "asset.hanok.answer": "Test answer for the hanok experience",
    "asset.store.answer": "Test answer for the store",
  });
  const EN = GUIDE_HELP_MESSAGES_EN;

  beforeEach(() => {
    vi.stubEnv("VITE_GUIDE_AI_ENABLED", "false");
    localeStore.setState({ locale: "en" });
  });

  afterEach(() => {
    localeStore.setState({ locale: DEFAULT_LOCALE });
  });

  function openEnglishHelpPanel(): HTMLElement {
    render(
      <GuideHelpHarness
        situation={INTRO_WITHOUT_NUMBERS}
        aiController={createGuideAiController()}
        messages={EN_MESSAGES}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: EN.openButton }));

    return screen.getByRole("dialog", { name: EN.panelTitle });
  }

  test("패널 제목·입력 칸·칩 제목을 영어로 보여 주고 첫 칩은 영어 질문이다", () => {
    const panel = openEnglishHelpPanel();

    expect(within(panel).getByText(EN.chipsTitle)).toBeVisible();
    expect(getChipNames(panel)[0]).toBe(EN_MESSAGES["usage.getNumbers.question"]);
    expect(within(panel).getByRole("textbox", { name: EN.inputLabel })).toHaveAttribute(
      "placeholder",
      EN.inputPlaceholder
    );
    expect(within(panel).getByRole("button", { name: EN.submit })).toBeInTheDocument();
  });

  test("'See all'은 영어 분류 제목 아래 모든 주제를 영어 질문으로 보여 준다", () => {
    const panel = openEnglishHelpPanel();

    fireEvent.click(within(panel).getByRole("button", { name: EN.showAll }));

    expect(
      within(panel)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual([EN.categories.usage, EN.categories.concept, EN.categories.theme]);
    expect([...getChipNames(panel)].sort()).toEqual(
      GUIDE_TOPICS.map((topic) => EN_MESSAGES[topic.question]).sort()
    );
    expect(within(panel).getByRole("button", { name: EN.showHome })).toBeVisible();
  });

  test("영어 칩을 누르면 영어 사전의 질문과 답을 보여 준다", () => {
    const panel = openEnglishHelpPanel();

    fireEvent.click(
      within(panel).getByRole("button", { name: EN_MESSAGES["usage.getNumbers.question"] })
    );

    expect(
      within(panel).getByRole("heading", {
        level: 3,
        name: EN_MESSAGES["usage.getNumbers.question"],
      })
    ).toBeVisible();
    expect(within(panel).getByText(EN_MESSAGES["usage.getNumbers.answer"])).toBeVisible();
  });
});

describe("GuideHelpPanel AI 주제 찾기(REQ-F-010)", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_GUIDE_AI_ENABLED", "true");
    stubUserAgentData(DESKTOP_CHROME_USER_AGENT_DATA);
  });

  test("available: 동의·진행률·켜기 없이, 질문하면 찾는 중을 거쳐 'AI로 찾음'과 사전 질문 제목을 보여 준다", async () => {
    const { panel } = await openHelpPanelWithAi({
      availability: "available",
      respond: () => '{"topic":"usage.stamps"}',
    });
    expectNoAiUi(panel);

    askInPanel(panel, "방문 인증 도장은 몇 개까지 받아?");
    expect(within(panel).getByText(AI_MESSAGES.finding)).toBeVisible();
    await act(flushPromises);

    expect(within(panel).getByText(AI_MESSAGES.foundByAi)).toBeVisible();
    expect(
      within(panel).getByRole("heading", { level: 3, name: MESSAGES["usage.stamps.question"] })
    ).toBeVisible();
    expect(within(panel).getByText(MESSAGES["usage.stamps.answer"])).toBeVisible();
  });

  test("downloadable: 'AI로 더 잘 찾기' 버튼과 22GB 안내를 보여 준다", async () => {
    const { panel, fake } = await openHelpPanelWithAi({ availability: "downloadable" });

    expect(within(panel).getByRole("button", { name: AI_MESSAGES.accept })).toBeVisible();
    expect(within(panel).getByRole("button", { name: AI_MESSAGES.decline })).toBeVisible();
    expect(within(panel).getByText(/22GB/)).toBeVisible();
    expect(fake.createCalls).toHaveLength(0);
  });

  test("downloading: 진행률 막대를 보여 주고, 질문은 AI 없이 검색어 찾기로 답한다", async () => {
    const { panel, fake } = await openHelpPanelWithAi({
      availability: "downloading",
      holdCreate: true,
    });
    expect(within(panel).getByRole("progressbar", { name: AI_MESSAGES.downloading })).toBeVisible();

    askInPanel(panel, "다트가 안 돼");

    expect(
      within(panel).getByRole("heading", { level: 3, name: MESSAGES["usage.dartBlocked.question"] })
    ).toBeVisible();
    expect(within(panel).queryByText(AI_MESSAGES.foundByAi)).not.toBeInTheDocument();
    expect(fake.prompts).toHaveLength(0);
  });

  test("unavailable: AI 화면이 없다", async () => {
    const { panel, fake } = await openHelpPanelWithAi({ availability: "unavailable" });

    expectNoAiUi(panel);
    expect(fake.createCalls).toHaveLength(0);
  });

  test("LanguageModel이 없는 브라우저: AI 화면이 없다", async () => {
    const panel = openHelpPanel();
    await act(flushPromises);

    expectNoAiUi(panel);
  });

  test.each([
    ["데스크톱 엣지", DESKTOP_EDGE_USER_AGENT_DATA],
    ["모바일 크롬", MOBILE_CHROME_USER_AGENT_DATA],
  ])(
    "%s: 같은 이름 API가 있어도 AI 화면이 없고 availability()도 부르지 않는다",
    async (_name, data) => {
      stubUserAgentData(data);
      const { panel, fake } = await openHelpPanelWithAi({ availability: "downloadable" });

      expectNoAiUi(panel);
      expect(fake.availabilityCalls).toHaveLength(0);
    }
  );

  test("동의 전 질문으로는 create()가 없고, 동의를 누르면 그 클릭 안에서 create()를 부른다", async () => {
    const { panel, fake } = await openHelpPanelWithAi({
      availability: "downloadable",
      holdCreate: true,
    });

    askInPanel(panel, "다트가 안 돼");
    expect(fake.createCalls).toHaveLength(0);

    fireEvent.click(within(panel).getByRole("button", { name: AI_MESSAGES.accept }));
    expect(fake.createCalls).toHaveLength(1);

    expect(within(panel).getByRole("progressbar", { name: AI_MESSAGES.downloading })).toBeVisible();
    expect(
      within(panel).queryByRole("button", { name: AI_MESSAGES.accept })
    ).not.toBeInTheDocument();
  });

  test("'다음에'를 누르면 새로고침 뒤에도 동의 카드 대신 'AI 찾기 켜기'를 보여 주고, 누르면 동의 카드가 다시 나온다", async () => {
    const first = await openHelpPanelWithAi({ availability: "downloadable" });
    fireEvent.click(within(first.panel).getByRole("button", { name: AI_MESSAGES.decline }));
    expect(within(first.panel).getByRole("button", { name: AI_MESSAGES.turnOn })).toBeVisible();
    cleanup(); // 새로고침: 화면을 내리고 새 컨트롤러로 다시 연다

    const reloaded = await openHelpPanelWithAi({ availability: "downloadable" });

    expect(
      within(reloaded.panel).queryByRole("button", { name: AI_MESSAGES.accept })
    ).not.toBeInTheDocument();
    fireEvent.click(within(reloaded.panel).getByRole("button", { name: AI_MESSAGES.turnOn }));
    await act(flushPromises);

    expect(within(reloaded.panel).getByRole("button", { name: AI_MESSAGES.accept })).toBeVisible();
    expect(first.fake.createCalls).toHaveLength(0);
    expect(reloaded.fake.createCalls).toHaveLength(0);
  });
});
