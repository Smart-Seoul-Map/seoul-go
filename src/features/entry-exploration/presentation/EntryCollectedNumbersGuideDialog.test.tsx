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

const STEPS = ENTRY_MESSAGES_KO.numberGuide.steps;

afterEach(() => {
  cleanup();
  trackMock.mockClear();
  localeStore.setState({ locale: DEFAULT_LOCALE });
});

function goToStep(count: number): void {
  for (let index = 0; index < count; index += 1) {
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
  }
}

describe("EntryCollectedNumbersGuideDialog", () => {
  test("walks through visiting, earning numbers and throwing the dart", () => {
    const onOpenChange = vi.fn();
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={onOpenChange} />);

    expect(screen.getByRole("heading", { name: STEPS[0].title })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "이전" })).toBeNull();

    goToStep(1);
    expect(screen.getByRole("heading", { name: STEPS[1].title })).toBeTruthy();
    expect(screen.getByText(ENTRY_MESSAGES_KO.numberGuide.clueLead)).toBeTruthy();
    expect(screen.queryByText(/슬롯/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "이전" }));
    expect(screen.getByRole("heading", { name: STEPS[0].title })).toBeTruthy();

    goToStep(2);
    expect(screen.getByRole("heading", { name: STEPS[2].title })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "시작하기" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(trackMock).toHaveBeenCalledWith({ name: "entry_guide_close", step: 3, completed: true });
  });

  test("does not mention slot numbers on any step", () => {
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);
    const dialog = screen.getByRole("dialog", { name: ENTRY_MESSAGES_KO.numberGuide.title });

    STEPS.forEach((step, index) => {
      if (index > 0) goToStep(1);
      expect(screen.getByRole("heading", { name: step.title })).toBeTruthy();
      expect(dialog.textContent).not.toContain("슬롯");
    });
  });

  test("starts again from the first step when reopened", () => {
    const { rerender } = render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);
    goToStep(2);

    rerender(<EntryCollectedNumbersGuideDialog open={false} onOpenChange={vi.fn()} />);
    rerender(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);

    expect(screen.getByRole("heading", { name: STEPS[0].title })).toBeTruthy();
  });

  test("closes with the close button and records the step it was closed on", () => {
    const onOpenChange = vi.fn();
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={onOpenChange} />);
    goToStep(1);

    fireEvent.click(screen.getByRole("button", { name: "닫기" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(trackMock).toHaveBeenCalledWith({
      name: "entry_guide_close",
      step: 2,
      completed: false,
    });
  });

  test("closes when the backdrop is clicked", () => {
    const onOpenChange = vi.fn();
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByTestId("app-dialog-backdrop"));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("shows the help panel link on every step only when the help panel can be opened", () => {
    const helpLink = ENTRY_MESSAGES_KO.numberGuide.helpLink;
    const { rerender } = render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);
    expect(screen.queryByRole("button", { name: helpLink })).toBeNull();

    rerender(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} onHelpOpen={vi.fn()} />);
    STEPS.forEach((step, index) => {
      if (index > 0) goToStep(1);
      expect(screen.getByRole("heading", { name: step.title })).toBeTruthy();
      expect(screen.getByRole("button", { name: helpLink })).toBeTruthy();
    });
  });

  test("closes the guide, records the step, then opens the help panel from the link", () => {
    const onOpenChange = vi.fn();
    const onHelpOpen = vi.fn();
    render(
      <EntryCollectedNumbersGuideDialog open onOpenChange={onOpenChange} onHelpOpen={onHelpOpen} />
    );
    goToStep(1);

    fireEvent.click(screen.getByRole("button", { name: ENTRY_MESSAGES_KO.numberGuide.helpLink }));

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(onHelpOpen).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.invocationCallOrder[0]).toBeLessThan(
      onHelpOpen.mock.invocationCallOrder[0]
    );
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "entry_guide_close",
      step: 2,
      completed: false,
    });
  });

  test("opens the national point number page in a new tab without sharing the opener", () => {
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);
    goToStep(1);

    const link = screen.getByRole("link", {
      name: ENTRY_MESSAGES_KO.numberGuide.nationalPointLinkLabel,
    });
    expect(link.getAttribute("href")).toBe(ENTRY_NATIONAL_POINT_LINK.href);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  test("keeps the current step and shows it in English when the language changes", () => {
    const EN = ENTRY_MESSAGES_EN.numberGuide;
    render(<EntryCollectedNumbersGuideDialog open onOpenChange={vi.fn()} />);
    goToStep(1);

    act(() => localeStore.setState({ locale: "en" }));

    expect(screen.getByRole("dialog", { name: EN.title })).toBeTruthy();
    expect(screen.getByRole("heading", { name: EN.steps[1].title })).toBeTruthy();
    expect(screen.getByRole("button", { name: EN.previous })).toBeTruthy();
    expect(screen.getByRole("link", { name: EN.nationalPointLinkLabel }).getAttribute("href")).toBe(
      ENTRY_NATIONAL_POINT_LINK.href
    );
  });
});
