import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { localeStore } from "@shared/lib/i18n/localeStore";

import type { GuideAiStatus } from "../application/guideAiController";
import { GUIDE_HELP_MESSAGES_EN } from "../config/guideHelpMessages.en";
import { GUIDE_HELP_MESSAGES_KO } from "../config/guideHelpMessages.ko";
import { GuideAiStatusBar } from "./GuideAiStatusBar";

const MESSAGES = GUIDE_HELP_MESSAGES_KO.ai;

function renderStatusBar(status: GuideAiStatus) {
  const handlers = { onAccept: vi.fn(), onDecline: vi.fn(), onTurnOn: vi.fn() };
  const view = render(<GuideAiStatusBar status={status} {...handlers} />);

  return { ...view, ...handlers };
}

afterEach(() => {
  cleanup();
  localeStore.setState({ locale: DEFAULT_LOCALE });
});

describe("GuideAiStatusBar", () => {
  test("offer: 안내 문구와 동의·거절 버튼 2개를 보여 주고 각 버튼은 자기 동작만 부른다", () => {
    const { onAccept, onDecline, onTurnOn } = renderStatusBar({ kind: "offer" });
    const offer = screen.getByRole("region", { name: MESSAGES.offerTitle });

    expect(offer).toHaveTextContent(MESSAGES.offerBody);
    expect(offer).toHaveTextContent(MESSAGES.offerNote);
    expect(offer).toHaveTextContent("22GB");
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      MESSAGES.accept,
      MESSAGES.decline,
    ]);

    fireEvent.click(screen.getByRole("button", { name: MESSAGES.accept }));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onDecline).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: MESSAGES.decline }));
    expect(onDecline).toHaveBeenCalledTimes(1);
    expect(onTurnOn).not.toHaveBeenCalled();
  });

  test("downloading(진행률 모름): 값 없는 진행률 막대와 'AI 준비 중'", () => {
    renderStatusBar({ kind: "downloading", progress: null });

    expect(screen.getByRole("progressbar", { name: MESSAGES.downloading })).not.toHaveAttribute(
      "value"
    );
    expect(screen.getByText(MESSAGES.downloading, { exact: true })).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  test("downloading 0.42: 'AI 준비 중 42%'와 값 0.42인 진행률 막대", () => {
    renderStatusBar({ kind: "downloading", progress: 0.42 });

    expect(screen.getByRole("progressbar", { name: MESSAGES.downloading })).toHaveAttribute(
      "value",
      "0.42"
    );
    expect(screen.getByText(`${MESSAGES.downloading} 42%`, { exact: true })).toBeVisible();
  });

  test("declined: 'AI 찾기 켜기' 버튼 하나만 보여 준다", () => {
    const { onTurnOn, onAccept } = renderStatusBar({ kind: "declined" });

    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      MESSAGES.turnOn,
    ]);
    expect(screen.queryByText(MESSAGES.offerBody)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: MESSAGES.turnOn }));
    expect(onTurnOn).toHaveBeenCalledTimes(1);
    expect(onAccept).not.toHaveBeenCalled();
  });

  test.each([
    { kind: "off" },
    { kind: "checking" },
    { kind: "preparing" },
    { kind: "ready" },
  ] satisfies GuideAiStatus[])("$kind: 아무것도 그리지 않는다", (status) => {
    const { container } = renderStatusBar(status);

    expect(container).toBeEmptyDOMElement();
  });

  test("영어 화면: 동의 카드와 진행률 문구를 영어 사전으로 보여 준다", () => {
    const EN = GUIDE_HELP_MESSAGES_EN.ai;
    localeStore.setState({ locale: "en" });
    const { rerender, onAccept, onDecline, onTurnOn } = renderStatusBar({ kind: "offer" });

    expect(screen.getByRole("region", { name: EN.offerTitle })).toHaveTextContent(EN.offerBody);
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      EN.accept,
      EN.decline,
    ]);

    rerender(
      <GuideAiStatusBar
        status={{ kind: "downloading", progress: 0.42 }}
        onAccept={onAccept}
        onDecline={onDecline}
        onTurnOn={onTurnOn}
      />
    );
    expect(screen.getByText(`${EN.downloading} 42%`, { exact: true })).toBeVisible();
    expect(screen.getByRole("progressbar", { name: EN.downloading })).toBeVisible();
  });
});
