import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { localeStore } from "@shared/lib/i18n/localeStore";

import { stampCourseStore } from "../application/useStampCourseStore";
import { createStampCourseStore } from "../application/stampCourseStore";
import { COURSE_MESSAGES_EN } from "../config/courseMessages.en";
import { MAX_STAMP_COURSE_PLACES } from "../domain/stampCourse";
import { StampCourseSummary } from "./StampCourseSummary";

const place = {
  id: "market",
  name: "해방촌 신흥시장",
  position: { lat: 37.54, lng: 126.98 },
  themeId: "100032",
};

beforeEach(() => stampCourseStore.getState().clearPlaces());
afterEach(() => {
  cleanup();
  stampCourseStore.getState().clearPlaces();
  localeStore.setState({ locale: DEFAULT_LOCALE });
});

test("코스 추가와 삭제를 반영하고 중복 추가는 개수를 늘리지 않는다", () => {
  render(<StampCourseSummary />);
  expect(screen.getByRole("status")).toHaveTextContent("스탬프 0/6");
  act(() => {
    stampCourseStore.getState().addPlace(place);
  });
  expect(screen.getByRole("status")).toHaveTextContent("스탬프 1/6");
  act(() => {
    stampCourseStore.getState().addPlace(place);
  });
  expect(screen.getByRole("status")).toHaveTextContent("스탬프 1/6");
  act(() => {
    stampCourseStore.getState().removePlace(place.id);
  });
  expect(screen.getByRole("status")).toHaveTextContent("스탬프 0/6");
  expect(screen.getByRole("button", { name: "코스 보기" })).toHaveAttribute(
    "aria-disabled",
    "true"
  );
});

test("저장소에서 복원한 코스 개수를 표시한다", () => {
  stampCourseStore.getState().addPlace(place);
  const restoredStore = createStampCourseStore();
  stampCourseStore.setState({ places: restoredStore.getState().places });
  render(<StampCourseSummary />);
  expect(screen.getByRole("status")).toHaveTextContent("스탬프 1/6");
});

test("연결된 코스 보기 버튼으로 패널을 연다", () => {
  const onOpen = vi.fn();
  render(<StampCourseSummary onOpen={onOpen} />);
  const button = screen.getByRole("button", { name: "코스 보기" });
  expect(button).not.toHaveAttribute("aria-disabled");
  fireEvent.click(button);
  expect(onOpen).toHaveBeenCalledOnce();
});

test("영어 화면에서는 같은 코스 개수를 영어 문구로 보여 준다", () => {
  stampCourseStore.getState().addPlace(place);
  render(<StampCourseSummary onOpen={vi.fn()} />);
  expect(screen.getByRole("status")).toHaveTextContent("스탬프 1/6");

  act(() => localeStore.setState({ locale: "en" }));

  expect(screen.getByRole("status")).toHaveTextContent(
    COURSE_MESSAGES_EN.summary.count(1, MAX_STAMP_COURSE_PLACES)
  );
  expect(screen.getByRole("button", { name: COURSE_MESSAGES_EN.summary.open })).toBeVisible();
  expect(stampCourseStore.getState().places.map(({ id }) => id)).toEqual([place.id]);
});
