import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { useGuideHelp } from "../application/useGuideHelp";
import { GUIDE_HELP_MESSAGES } from "../config/guideHelpMessages";
import { createGuideMessagesKo } from "../config/guideMessages.ko";
import { GUIDE_TOPICS } from "../config/guideTopics";
import type { GuideSituation } from "../domain/guideChips";
import { GUIDE_QUESTION_MAX_LENGTH } from "../domain/guideKeywordSearch";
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

// 앱의 연결과 같은 모양: 입구·"?"·패널이 한 useGuideHelp를 함께 쓴다.
function GuideHelpHarness({ situation }: { situation: GuideSituation }): ReactElement {
  const help = useGuideHelp();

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
      <GuideHelpPanel help={help} messages={MESSAGES} situation={situation} />
    </>
  );
}

function openHelpPanel(situation: GuideSituation = INTRO_WITHOUT_NUMBERS): HTMLElement {
  render(<GuideHelpHarness situation={situation} />);
  fireEvent.click(screen.getByRole("button", { name: GUIDE_HELP_MESSAGES.openButton }));

  return screen.getByRole("dialog", { name: GUIDE_HELP_MESSAGES.panelTitle });
}

function getChipNames(panel: HTMLElement): string[] {
  return within(panel)
    .getAllByRole("list")
    .flatMap((list) => within(list).getAllByRole("button"))
    .map((chip) => chip.textContent ?? "");
}

function askInPanel(panel: HTMLElement, question: string): void {
  fireEvent.change(within(panel).getByRole("textbox", { name: GUIDE_HELP_MESSAGES.inputLabel }), {
    target: { value: question },
  });
  fireEvent.click(within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES.submit }));
}

afterEach(() => {
  cleanup();
  trackMock.mockClear();
});

describe("GuideHelpPanel", () => {
  test("인트로에서 번호가 0개면 첫 칩이 '번호는 어떻게 받나요?'이고 칩은 4개를 넘지 않는다", () => {
    const panel = openHelpPanel();
    const chips = getChipNames(panel);

    expect(panel).not.toHaveAttribute("aria-modal");
    expect(chips[0]).toBe("번호는 어떻게 받나요?");
    expect(chips.length).toBeLessThanOrEqual(4);
    expect(within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES.showAll })).toBeVisible();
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

    fireEvent.click(within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES.showAll }));

    expect(
      within(panel)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual(["사용법", "개념", "테마"]);
    const chips = getChipNames(panel);
    expect(chips).toHaveLength(GUIDE_TOPICS.length);
    expect([...chips].sort()).toEqual(GUIDE_TOPICS.map((topic) => MESSAGES[topic.question]).sort());
    expect(within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES.showHome })).toBeVisible();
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

    fireEvent.click(within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES.showAll }));
    fireEvent.click(within(panel).getByRole("button", { name: MESSAGES["asset.hanok.question"] }));

    expect(within(panel).getByText("테스트용 한옥체험 답")).toBeVisible();
  });

  test("패널 입력창에 관계없는 문장을 보내면 모름 안내와 상황 칩을 보여 주고 문장은 다시 보여 주지 않는다", () => {
    const panel = openHelpPanel();

    askInPanel(panel, "오늘 점심 뭐 먹지");

    expect(within(panel).getByText(GUIDE_HELP_MESSAGES.unknown)).toBeVisible();
    expect(getChipNames(panel)[0]).toBe("번호는 어떻게 받나요?");
    expect(panel).not.toHaveTextContent("오늘 점심");
    expect(
      within(panel).getByRole("textbox", { name: GUIDE_HELP_MESSAGES.inputLabel })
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
    expect(within(panel).getByText(GUIDE_HELP_MESSAGES.alternativesTitle)).toBeVisible();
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
      within(panel).getByRole("heading", { level: 2, name: GUIDE_HELP_MESSAGES.panelTitle })
    );
    fireEvent.pointerDown(screen.getByRole("button", { name: GUIDE_HELP_MESSAGES.openButton }));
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
    const input = within(panel).getByRole("textbox", { name: GUIDE_HELP_MESSAGES.inputLabel });

    expect(input).toHaveAttribute("maxlength", String(GUIDE_QUESTION_MAX_LENGTH));
    fireEvent.change(input, { target: { value: "   " } });

    expect(within(panel).getByRole("button", { name: GUIDE_HELP_MESSAGES.submit })).toBeDisabled();
  });
});
