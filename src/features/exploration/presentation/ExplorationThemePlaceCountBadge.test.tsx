import "@testing-library/jest-dom/vitest";

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { localeStore } from "@shared/lib/i18n/localeStore";

import { EXPLORATION_MESSAGES_EN } from "../config/explorationMessages.en";
import { ExplorationThemePlaceCountBadge } from "./ExplorationThemePlaceCountBadge";

afterEach(() => {
  cleanup();
  localeStore.setState({ locale: DEFAULT_LOCALE });
});

describe("ExplorationThemePlaceCountBadge", () => {
  test("테마명과 방문 장소 개수를 읽기 전용 배지로 표시한다", () => {
    render(
      <ExplorationThemePlaceCountBadge name="서울 야경명소" totalCount={2} visitedCount={0} />
    );

    expect(screen.getByLabelText("서울 야경명소 장소 0/2")).toBeInTheDocument();
    expect(screen.getByText("서울 야경명소")).toBeInTheDocument();
    expect(screen.getByText("0/2")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(
      screen.getByLabelText("서울 야경명소 장소 0/2").querySelector(".AppBadge-leading")
    ).toBeNull();
  });

  test("영어 화면에서는 넘겨받은 테마 이름으로 영어 접근 이름을 만든다", () => {
    localeStore.setState({ locale: "en" });
    render(
      <ExplorationThemePlaceCountBadge
        name="Seoul Night View Spots"
        totalCount={2}
        visitedCount={1}
      />
    );

    expect(
      screen.getByLabelText(EXPLORATION_MESSAGES_EN.themeBadge("Seoul Night View Spots", 1, 2))
    ).toBeInTheDocument();
    expect(screen.getByText("Seoul Night View Spots")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
  });
});
