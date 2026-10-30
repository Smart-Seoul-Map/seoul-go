import "@testing-library/jest-dom/vitest";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { localeStore } from "@shared/lib/i18n/localeStore";

import { EXPLORATION_MESSAGES_EN } from "../config/explorationMessages.en";
import { ExplorationPlaceCard } from "./ExplorationPlaceCard";

const place = {
  id: "place-1",
  imageUrl: "https://example.com/place.jpg",
  markerColor: "#c92a2a",
  name: "Namsan Tower",
  position: {
    lat: 37.5,
    lng: 126.9,
  },
  themeId: "100032",
  themeName: "서울 미래유산",
};

const noopAddToCourse = () => {};

describe("ExplorationPlaceCard", () => {
  afterEach(() => {
    cleanup();
    localeStore.setState({ locale: DEFAULT_LOCALE });
  });

  test("renders the place name and image", () => {
    render(<ExplorationPlaceCard onAddToCourse={noopAddToCourse} place={place} />);

    expect(screen.getByText("Namsan Tower")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Namsan Tower 대표 이미지" })).toHaveAttribute(
      "src",
      "https://example.com/place.jpg"
    );
  });

  test("separates the layered card body from the footer", () => {
    const { container } = render(
      <ExplorationPlaceCard onAddToCourse={noopAddToCourse} place={place} />
    );

    expect(container.querySelector(".exploration-place-card-panel-line")).not.toBeInTheDocument();

    const cardBody = container.querySelector<HTMLElement>(".exploration-place-card-body");
    const footer = container.querySelector<HTMLElement>(".exploration-place-card-footer");

    expect(cardBody).toContainElement(
      container.querySelector<HTMLElement>(".exploration-place-card-header")
    );
    expect(cardBody).toContainElement(
      container.querySelector<HTMLElement>(".exploration-place-card-panel")
    );
    expect(container.querySelector<HTMLElement>(".exploration-place-card-panel")).toContainElement(
      container.querySelector<HTMLElement>(".exploration-place-card-panel-inner")
    );
    expect(
      container.querySelector<HTMLElement>(".exploration-place-card-panel-inner")
    ).toContainElement(
      container.querySelector<HTMLElement>(".exploration-place-card-panel-surface")
    );
    expect(cardBody).not.toContainElement(footer);
    expect(footer?.previousElementSibling).toBe(cardBody);
  });

  test("calls add handler when course button is clicked", () => {
    const handleAddToCourse = vi.fn();

    render(<ExplorationPlaceCard onAddToCourse={handleAddToCourse} place={place} />);

    fireEvent.click(screen.getByRole("button", { name: "스탬프 코스 추가" }));

    expect(handleAddToCourse).toHaveBeenCalledWith(place);
  });

  test("shows the Korean name with a romanized line and English labels on the English screen", () => {
    localeStore.setState({ locale: "en" });
    const koreanPlace = { ...place, name: "경복궁" };

    render(<ExplorationPlaceCard onAddToCourse={noopAddToCourse} place={koreanPlace} />);

    expect(screen.getByText("경복궁")).toBeInTheDocument();
    expect(screen.getByText("Gyeongbokgung")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: EXPLORATION_MESSAGES_EN.placeCard.imageAlt("경복궁") })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: EXPLORATION_MESSAGES_EN.placeCard.addToCourse })
    ).toBeInTheDocument();
  });

  test("does not show a romanized line on the Korean screen", () => {
    const { container } = render(
      <ExplorationPlaceCard onAddToCourse={noopAddToCourse} place={{ ...place, name: "경복궁" }} />
    );

    expect(screen.queryByText("Gyeongbokgung")).not.toBeInTheDocument();
    expect(container.querySelector(".exploration-place-card-message .AppCaption")).toBeNull();
  });
});
