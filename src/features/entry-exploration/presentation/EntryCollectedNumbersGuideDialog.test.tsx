import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { localeStore } from "@shared/lib/i18n/localeStore";

import { ENTRY_MESSAGES_EN } from "../config/entryMessages.en";
import { ENTRY_MESSAGES_KO } from "../config/entryMessages.ko";
import { ENTRY_NATIONAL_POINT_LINK } from "../config/entryNationalPointLink";
import { EntryCollectedNumbersGuideDialog } from "./EntryCollectedNumbersGuideDialog";

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));
vi.mock("@shared/lib/analytics/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@shared/lib/analytics/analytics")>()),
  track: trackMock,
}));

const KO = ENTRY_MESSAGES_KO.numberGuide;

afterEach(() => {
  cleanup();
  trackMock.mockClear();
  localeStore.setState({ locale: DEFAULT_LOCALE });
});

describe("EntryCollectedNumbersGuideDialog", () => {
  test("explains the grid numbers with a clue card that starts from the visited place", () => {
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);

    const dialog = screen.getByRole("dialog", { name: "번호 안내" });
    const lines = Array.from(
      dialog.querySelectorAll(".entry-numbers-guide-line"),
      (line) => line.textContent
    );
    expect(lines).toEqual([
      "장소를 방문해 얻은 번호는",
      "서울탐방GO에서 탐방할 위치를 찾는 단서예요!",
    ]);
  });

  test("does not mention slot numbers", () => {
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);

    expect(screen.getByRole("dialog", { name: KO.title }).textContent).not.toContain("슬롯");
  });

  test("closes with the close button", () => {
    const onOpenChange = vi.fn();
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByRole("button", { name: "닫기" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("closes when the backdrop is clicked", () => {
    const onOpenChange = vi.fn();
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByTestId("app-dialog-backdrop"));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("shows the help panel link only when the help panel can be opened", () => {
    const { rerender } = render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);
    expect(screen.queryByRole("button", { name: KO.helpLink })).toBeNull();

    rerender(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} onHelpOpen={vi.fn()} />);

    expect(screen.getByRole("button", { name: KO.helpLink })).toBeTruthy();
  });

  test("closes the guide, then opens the help panel from the link without recording a guide close", () => {
    const onOpenChange = vi.fn();
    const onHelpOpen = vi.fn();
    render(
      <EntryCollectedNumbersGuideDialog open onOpenChange={onOpenChange} onHelpOpen={onHelpOpen} />
    );

    fireEvent.click(screen.getByRole("button", { name: KO.helpLink }));

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(onHelpOpen).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.invocationCallOrder[0]).toBeLessThan(
      onHelpOpen.mock.invocationCallOrder[0]
    );
    // entry_guide_close는 첫 진입 가이드(오버레이)만 남긴다.
    expect(trackMock).not.toHaveBeenCalled();
  });

  test("opens the national point number page in a new tab without sharing the opener", () => {
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);

    const link = screen.getByRole("link", { name: KO.nationalPointLinkLabel });
    expect(link.getAttribute("href")).toBe(ENTRY_NATIONAL_POINT_LINK.href);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  test("shows the open guide in English when the language changes", () => {
    const EN = ENTRY_MESSAGES_EN.numberGuide;
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} onHelpOpen={vi.fn()} />);

    act(() => localeStore.setState({ locale: "en" }));

    expect(screen.getByRole("dialog", { name: EN.title })).toBeTruthy();
    expect(screen.getByText(EN.clueLead)).toBeTruthy();
    expect(screen.getByRole("button", { name: EN.close })).toBeTruthy();
    expect(screen.getByRole("button", { name: EN.helpLink })).toBeTruthy();
    expect(screen.getByRole("link", { name: EN.nationalPointLinkLabel }).getAttribute("href")).toBe(
      ENTRY_NATIONAL_POINT_LINK.href
    );
  });
});
