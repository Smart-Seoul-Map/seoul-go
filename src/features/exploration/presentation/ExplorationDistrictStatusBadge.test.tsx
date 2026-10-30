import "@testing-library/jest-dom/vitest";

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { localeStore } from "@shared/lib/i18n/localeStore";

import { EXPLORATION_MESSAGES_EN } from "../config/explorationMessages.en";
import { ExplorationDistrictStatusBadge } from "./ExplorationDistrictStatusBadge";

afterEach(() => {
  cleanup();
  localeStore.setState({ locale: DEFAULT_LOCALE });
});

describe("ExplorationDistrictStatusBadge", () => {
  test("현재 탐방 중인 자치구를 읽기 전용 배지로 표시한다", () => {
    render(<ExplorationDistrictStatusBadge districtName="용산구" />);

    expect(screen.getByLabelText("현재 용산구 탐방중")).toBeInTheDocument();
    const badge = screen.getByLabelText("현재 용산구 탐방중");
    expect(badge).toHaveTextContent(/^용산구$/);
    expect(badge).toHaveAttribute("data-tone", "neutral");
    expect(badge.querySelector(".AppBadge-leading")).toBeNull();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  test("영어 화면에서는 넘겨받은 자치구 영어 이름으로 영어 접근 이름을 만든다", () => {
    localeStore.setState({ locale: "en" });
    render(<ExplorationDistrictStatusBadge districtName="Yongsan-gu" />);

    const badge = screen.getByLabelText(EXPLORATION_MESSAGES_EN.districtBadge("Yongsan-gu"));
    expect(badge).toHaveTextContent(/^Yongsan-gu$/);
  });
});
