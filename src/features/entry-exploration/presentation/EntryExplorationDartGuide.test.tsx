import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { localeStore } from "@shared/lib/i18n/localeStore";

import type { EntryExplorationDartThrowResult } from "../application/entryExplorationSeoulTileMapViewInteraction";
import { ENTRY_MESSAGES_EN } from "../config/entryMessages.en";
import { EntryExplorationDartGuide } from "./EntryExplorationDartGuide";

const useIsMobileViewport = vi.fn(() => false);

vi.mock("@shared/lib/responsive/useIsMobileViewport", () => ({
  useIsMobileViewport: () => useIsMobileViewport(),
}));

const EN = ENTRY_MESSAGES_EN.dart;
const YONGSAN_DISTRICT_ID = 8;
// 격자번호는 국가지점번호 글자 기호라 영어 화면에서도 그대로다.
const GRID_NUMBER = "다사 54 49";

afterEach(() => {
  cleanup();
  useIsMobileViewport.mockReturnValue(false);
  localeStore.setState({ locale: DEFAULT_LOCALE });
});

describe("EntryExplorationDartGuide", () => {
  test("shows the intro card on desktop", () => {
    renderDartGuide();

    expect(screen.getByRole("heading", { name: "서울 지도에 화살을 쏴 볼까요?" })).toBeTruthy();
    expect(screen.getByText(/명중하면 오늘 탐방을 시작할/)).toBeTruthy();
  });

  test("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();

    render(
      <EntryExplorationDartGuide
        isVisible
        landedResult={null}
        onClose={onClose}
        onRetryThrow={vi.fn()}
        onStartExploration={vi.fn()}
        shotResult={null}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "격자번호 다트 닫기" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("hides the intro card on mobile and promotes the bottom hint text", () => {
    useIsMobileViewport.mockReturnValue(true);

    renderDartGuide();

    expect(screen.queryByText(/명중하면 오늘 탐방을 시작할/)).toBeNull();
    expect(screen.getByRole("heading", { name: "서울 지도에 화살을 쏴 볼까요?" })).toBeTruthy();
  });

  test("shows the landed district in Korean on the Korean screen", () => {
    renderDartGuide(createLandedResult(YONGSAN_DISTRICT_ID));

    expect(screen.getByRole("heading", { name: `${GRID_NUMBER} → 용산구` })).toBeTruthy();
    expect(screen.getByRole("button", { name: "용산구에서 탐방 시작 →" })).toBeTruthy();
  });

  test("shows the landed district by its English name on the English screen", () => {
    localeStore.setState({ locale: "en" });
    const onStartExploration = vi.fn();
    const result = createLandedResult(YONGSAN_DISTRICT_ID);
    renderDartGuide(result, onStartExploration);

    expect(
      screen.getByRole("heading", { name: EN.prompt.before + EN.prompt.accent + EN.prompt.after })
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: `${GRID_NUMBER} → Yongsan-gu` })).toBeTruthy();
    expect(screen.getByText(EN.result.locatedIn("Yongsan-gu"), { exact: false })).toBeTruthy();
    expect(screen.getByRole("button", { name: EN.result.retry })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: EN.result.start("Yongsan-gu") }));
    expect(onStartExploration).toHaveBeenCalledWith(result);
  });

  test("falls back to the English name for Seoul when the cell has no district", () => {
    localeStore.setState({ locale: "en" });
    renderDartGuide(createLandedResult(null));

    expect(
      screen.getByRole("heading", { name: `${GRID_NUMBER} → ${EN.result.fallbackDistrict}` })
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: EN.result.start(EN.result.fallbackDistrict) })
    ).toBeTruthy();
  });
});

function createLandedResult(districtId: number | null): EntryExplorationDartThrowResult {
  return {
    cell: { column: 0, row: 0 },
    districtId,
    gridNumber: GRID_NUMBER,
    viewportPoint: { x: 0.5, y: 0.5 },
  };
}

function renderDartGuide(
  landedResult: EntryExplorationDartThrowResult | null = null,
  onStartExploration = vi.fn()
) {
  return render(
    <EntryExplorationDartGuide
      isVisible
      landedResult={landedResult}
      onClose={vi.fn()}
      onRetryThrow={vi.fn()}
      onStartExploration={onStartExploration}
      shotResult={landedResult}
    />
  );
}
