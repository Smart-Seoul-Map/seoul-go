import "@testing-library/jest-dom/vitest";

import type { ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { LOCALE_STORAGE_KEY } from "@shared/lib/i18n/localeStorage";
import { localeStore } from "@shared/lib/i18n/localeStore";
import type { MapMarkerFeatureCollection } from "@shared/lib/maplibre/mapMarkerFeature";
import { AppToastProvider } from "@shared/ui/toast";
import { AppResponsivePanel } from "@shared/ui/responsive-panel";

import type { ExplorationPlaceMarkerSelection } from "../application/explorationPlaceMarkers";
import { visitedPlaceStore } from "../application/useVisitedPlaceStore";
import { EXPLORATION_MESSAGES_EN } from "../config/explorationMessages.en";
import { ExplorationPage, type ExplorationPanelLifecycleProps } from "./ExplorationPage";

type MockExplorationMapProps = {
  hasActivePanel?: boolean;
  onMapMoveRequest?: () => void;
  onPlaceMarkerSelect?: (place: ExplorationPlaceMarkerSelection) => void;
};

const explorationMapMock = vi.hoisted(() => ({
  latestProps: null as MockExplorationMapProps | null,
}));

vi.mock("./ExplorationMap", () => ({
  ExplorationMap: (props: MockExplorationMapProps) => {
    explorationMapMock.latestProps = props;

    return <div data-testid="exploration-map" />;
  },
}));

const themeProgressItems = [
  {
    id: "all",
    markerColor: null,
    markerColorToken: null,
    name: "방문지",
    totalCount: 3,
    visitedCount: 0,
  },
  {
    id: "night",
    markerColor: "#1971c2",
    markerColorToken: "--sg-place-theme-blue",
    name: "서울 야경명소",
    totalCount: 2,
    visitedCount: 0,
  },
] as const;

describe("ExplorationPage", () => {
  test("reopens linked recommendations after closing and hides the entry when the reference is removed", async () => {
    const renderPanel = ({
      open,
      onClose,
      onExitComplete,
      returnFocus,
    }: ExplorationPanelLifecycleProps) => (
      <AppResponsivePanel.Root open={open} skipAnimation>
        <AppResponsivePanel.Content
          title="근처 추천 장소"
          onExitComplete={onExitComplete}
          returnFocus={returnFocus}
        >
          <button onClick={onClose}>추천 닫기</button>
        </AppResponsivePanel.Content>
      </AppResponsivePanel.Root>
    );
    const page = (hasReference: boolean) => (
      <ExplorationPage
        themeProgressItems={themeProgressItems}
        hasLinkedPlaceReference={hasReference}
        renderLinkedPlacesPanel={renderPanel}
      />
    );
    const view = renderExplorationPage(page(false));
    expect(screen.queryByRole("button", { name: "근처 추천" })).not.toBeInTheDocument();
    view.rerender(<AppToastProvider>{page(true)}</AppToastProvider>);
    fireEvent.click(screen.getByRole("button", { name: "근처 추천" }));
    expect(screen.getByRole("dialog", { name: "근처 추천 장소" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "추천 닫기" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const reopen = screen.getByRole("button", { name: "근처 추천" });
    await vi.waitFor(() => expect(reopen).toHaveFocus());
    fireEvent.click(reopen);
    expect(screen.getByRole("dialog", { name: "근처 추천 장소" })).toBeInTheDocument();
    view.rerender(<AppToastProvider>{page(false)}</AppToastProvider>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "근처 추천" })).not.toBeInTheDocument();
  });

  test.each(["added", "duplicate", "full", "invalid-place"] as const)(
    "opens linked recommendations only for a successful eligible addition: %s",
    (status) => {
      const activate = vi.fn(() => true);
      renderExplorationPage(
        <ExplorationPage
          themeProgressItems={themeProgressItems}
          onAddPlaceToCourse={() => status}
          onActivateLinkedPlaces={activate}
          hasLinkedPlaceReference
          renderLinkedPlacesPanel={({ open, onExitComplete }) => (
            <AppResponsivePanel.Root open={open} skipAnimation>
              <AppResponsivePanel.Content title="근처 추천 장소" onExitComplete={onExitComplete} />
            </AppResponsivePanel.Root>
          )}
          renderPlacePanel={({ place, onAddToCourse, open, onExitComplete }) => (
            <AppResponsivePanel.Root open={open} skipAnimation>
              <AppResponsivePanel.Content title="장소 상세" onExitComplete={onExitComplete}>
                <button onClick={() => onAddToCourse?.(place)}>담기</button>
              </AppResponsivePanel.Content>
            </AppResponsivePanel.Root>
          )}
        />
      );
      act(() =>
        explorationMapMock.latestProps?.onPlaceMarkerSelect?.(createPlaceMarkerSelection())
      );
      fireEvent.click(screen.getByRole("button", { name: "담기" }));
      if (status === "added") {
        expect(activate).toHaveBeenCalledOnce();
        expect(screen.getByRole("dialog", { name: "근처 추천 장소" })).toBeInTheDocument();
        expect(screen.queryByRole("dialog", { name: "장소 상세" })).not.toBeInTheDocument();
      } else {
        expect(activate).not.toHaveBeenCalled();
        expect(screen.queryByRole("dialog", { name: "근처 추천 장소" })).not.toBeInTheDocument();
      }
    }
  );
  test("서울에디션25 방문만으로 진행률을 올리고 다시 표시해도 유지한다", () => {
    const markers = createPlaceMarkers();
    markers.features[0].properties.themeId = "1786321258890";
    const progress = [
      {
        id: "1786321258890",
        name: "서울에디션25",
        totalCount: 2,
        visitedCount: 0,
        markerColor: null,
        markerColorToken: "--sg-color-text-info",
      },
    ];
    const view = renderExplorationPage(
      <ExplorationPage placeMarkers={markers} themeProgressItems={progress} districtName="용산구" />
    );

    expect(screen.queryByText("서울에디션25 · 25 · 26")).not.toBeInTheDocument();
    expect(screen.getByLabelText("현재 용산구 탐방중")).toBeInTheDocument();
    expect(within(screen.getByLabelText("테마별 장소 개수")).getAllByRole("listitem")).toHaveLength(
      2
    );
    expect(screen.getByLabelText("서울에디션25 장소 0/2")).toBeInTheDocument();
    act(() =>
      explorationMapMock.latestProps?.onPlaceMarkerSelect?.({
        ...createPlaceMarkerSelection(),
        themeId: "1786321258890",
      })
    );
    expect(screen.getByLabelText("서울에디션25 장소 1/2")).toBeInTheDocument();
    view.unmount();
    renderExplorationPage(<ExplorationPage placeMarkers={markers} themeProgressItems={progress} />);
    expect(screen.getByLabelText("서울에디션25 장소 1/2")).toBeInTheDocument();
  });

  afterEach(() => {
    cleanup();
    visitedPlaceStore.setState({ placeIds: [] });
    explorationMapMock.latestProps = null;
    localeStore.setState({ locale: DEFAULT_LOCALE });
    localStorage.removeItem(LOCALE_STORAGE_KEY);
    document.documentElement.removeAttribute("lang");
  });

  test("지도 위에 테마별 장소 개수 배지를 표시한다", () => {
    renderExplorationPage(<ExplorationPage themeProgressItems={themeProgressItems} />);

    expect(screen.getByLabelText("서울 지도 탐색")).toBeInTheDocument();
    expect(screen.getByLabelText("테마별 장소 개수")).toBeInTheDocument();
    expect(screen.getByLabelText("서울 야경명소 장소 0/2")).toBeInTheDocument();
    expect(screen.getByText("방문지")).toBeInTheDocument();
    expect(screen.getByText("서울 야경명소")).toBeInTheDocument();
    expect(screen.getByText("0/3")).toBeInTheDocument();
    expect(screen.getByText("0/2")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    // 배지는 버튼이 아니다. 지도 위의 버튼은 오른쪽 위 언어 전환(REQ-F-011) 두 칸뿐이다.
    expect(
      within(screen.getByLabelText("테마별 장소 개수")).queryByRole("button")
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"))
    ).toEqual(["한국어", "English"]);
  });

  test("자치구 이름이 있을 때만 현재 탐방 상태 배지를 표시한다", () => {
    const { rerender } = renderExplorationPage(
      <ExplorationPage themeProgressItems={themeProgressItems} />
    );

    expect(screen.queryByLabelText("현재 용산구 탐방중")).not.toBeInTheDocument();

    rerender(
      <AppToastProvider>
        <ExplorationPage districtName="용산구" themeProgressItems={themeProgressItems} />
      </AppToastProvider>
    );

    expect(screen.getByLabelText("현재 용산구 탐방중")).toBeInTheDocument();
    expect(screen.getByText("용산구")).toBeInTheDocument();
  });

  test("저장된 방문 장소 수를 방문지와 테마별 배지에 반영한다", () => {
    visitedPlaceStore.setState({ placeIds: ["place-1"] });

    renderExplorationPage(
      <ExplorationPage
        placeMarkers={createPlaceMarkers()}
        themeProgressItems={themeProgressItems}
      />
    );

    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
  });

  test("장소 카드가 열린 시점에 방문 장소 수를 반영한다", () => {
    renderExplorationPage(
      <ExplorationPage
        placeMarkers={createPlaceMarkers()}
        themeProgressItems={themeProgressItems}
      />
    );

    expect(screen.getByText("0/3")).toBeInTheDocument();
    expect(screen.getByText("0/2")).toBeInTheDocument();

    act(() => {
      explorationMapMock.latestProps?.onPlaceMarkerSelect?.(createPlaceMarkerSelection());
    });

    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
  });

  test("도착한 장소와 코스 추가, 닫기 콜백을 주입된 패널에 전달한다", () => {
    const onAddPlaceToCourse = vi.fn(() => "added" as const);
    renderExplorationPage(
      <ExplorationPage
        onAddPlaceToCourse={onAddPlaceToCourse}
        renderPlacePanel={({ place, onAddToCourse, onClose, open, onExitComplete }) => (
          <AppResponsivePanel.Root open={open} skipAnimation>
            <AppResponsivePanel.Content
              title={place.name}
              showCloseButton={false}
              onExitComplete={onExitComplete}
            >
              <button onClick={() => onAddToCourse?.(place)}>스탬프 코스 추가</button>
              <button onClick={onClose}>닫기</button>
            </AppResponsivePanel.Content>
          </AppResponsivePanel.Root>
        )}
        themeProgressItems={themeProgressItems}
      />
    );
    const place = { ...createPlaceMarkerSelection(), name: "해방촌 신흥시장" };
    act(() => explorationMapMock.latestProps?.onPlaceMarkerSelect?.(place));

    const panel = screen.getByRole("dialog", { name: place.name });
    fireEvent.click(within(panel).getByRole("button", { name: "스탬프 코스 추가" }));
    expect(onAddPlaceToCourse).toHaveBeenCalledWith(place);
    fireEvent.click(within(panel).getByRole("button", { name: "닫기" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(visitedPlaceStore.getState().placeIds).toContain(place.id);
  });

  test("지도와 장소 패널에서 코스를 열고 두 패널을 동시에 표시하지 않는다", () => {
    renderExplorationPage(
      <ExplorationPage
        themeProgressItems={themeProgressItems}
        renderMapFooter={(onOpen) => <button onClick={onOpen}>코스 보기</button>}
        renderCoursePanel={({ onClose, open, onExitComplete }) => (
          <AppResponsivePanel.Root open={open} skipAnimation>
            <AppResponsivePanel.Content
              title="담긴 코스"
              showCloseButton={false}
              onExitComplete={onExitComplete}
            >
              <button onClick={onClose}>코스 닫기</button>
            </AppResponsivePanel.Content>
          </AppResponsivePanel.Root>
        )}
        renderPlacePanel={({ onOpenCourse, open, onExitComplete }) => (
          <AppResponsivePanel.Root open={open} skipAnimation>
            <AppResponsivePanel.Content
              title="장소 상세"
              showCloseButton={false}
              onExitComplete={onExitComplete}
            >
              <button onClick={onOpenCourse}>장소에서 코스 보기</button>
            </AppResponsivePanel.Content>
          </AppResponsivePanel.Root>
        )}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "코스 보기" }));
    expect(screen.getByRole("dialog", { name: "담긴 코스" })).toBeInTheDocument();
    act(() => explorationMapMock.latestProps?.onPlaceMarkerSelect?.(createPlaceMarkerSelection()));
    expect(screen.queryByRole("dialog", { name: "담긴 코스" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "장소 상세" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "장소에서 코스 보기" }));
    expect(screen.queryByRole("dialog", { name: "장소 상세" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "담긴 코스" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "코스 닫기" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "코스 보기" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "코스 보기" }));
    act(() => explorationMapMock.latestProps?.onMapMoveRequest?.());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("테마 배지마다 도움말 자리를 배지 오른쪽에 그리고 구 이름 배지에는 그리지 않는다", () => {
    const renderThemeHelp = vi.fn((theme: { id: string; name: string }) => (
      <button type="button">{`${theme.name} 도움말`}</button>
    ));
    renderExplorationPage(
      <ExplorationPage
        districtName="용산구"
        themeProgressItems={themeProgressItems}
        renderThemeHelp={renderThemeHelp}
      />
    );

    expect(renderThemeHelp).toHaveBeenCalledWith({ id: "all", name: "방문지" });
    expect(renderThemeHelp).toHaveBeenCalledWith({ id: "night", name: "서울 야경명소" });
    expect(renderThemeHelp).not.toHaveBeenCalledWith(expect.objectContaining({ name: "용산구" }));
    const list = screen.getByLabelText("테마별 장소 개수");
    expect(within(list).getAllByRole("button")).toHaveLength(themeProgressItems.length);
    const nightBadge = screen.getByLabelText("서울 야경명소 장소 0/2");
    const nightHelp = screen.getByRole("button", { name: "서울 야경명소 도움말" });
    expect(nightHelp.closest("li")).toBe(nightBadge.closest("li"));
    expect(
      within(screen.getByLabelText("현재 용산구 탐방중").closest("li")!).queryByRole("button")
    ).not.toBeInTheDocument();
  });

  test("도움말 입구를 지도 위에 그린다", () => {
    renderExplorationPage(
      <ExplorationPage
        themeProgressItems={themeProgressItems}
        helpEntry={<button type="button">도움말 열기</button>}
      />
    );

    expect(
      screen.getByRole("button", { name: "도움말 열기" }).closest(".exploration-help-entry")
    ).not.toBeNull();
  });

  test("도움말 입구가 없어도 오른쪽 위 묶음에 언어 전환을 그린다", () => {
    renderExplorationPage(<ExplorationPage themeProgressItems={themeProgressItems} />);

    expect(
      screen.getByRole("group", { name: "언어" }).closest(".exploration-help-entry")
    ).not.toBeNull();
  });

  test("전환 버튼으로 언어를 바꾸면 지도 위 문구만 영어가 되고 지도는 다시 만들지 않는다", () => {
    renderExplorationPage(
      <ExplorationPage districtName="Yongsan-gu" themeProgressItems={themeProgressItems} />
    );
    const map = screen.getByTestId("exploration-map");

    fireEvent.click(screen.getByRole("button", { name: "English" }));

    expect(screen.getByLabelText(EXPLORATION_MESSAGES_EN.page.mainLabel)).toBeInTheDocument();
    expect(
      screen.getByLabelText(EXPLORATION_MESSAGES_EN.page.themeCountListLabel)
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(EXPLORATION_MESSAGES_EN.themeBadge("서울 야경명소", 0, 2))
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(EXPLORATION_MESSAGES_EN.districtBadge("Yongsan-gu"))
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
    // 지도는 다시 만들지 않는다(같은 요소).
    expect(screen.getByTestId("exploration-map")).toBe(map);
  });

  test("앱이 띄운 도움말이 열려 있으면 지도에 열린 패널이 있다고 알려 캐릭터 이동을 막는다", () => {
    const view = renderExplorationPage(<ExplorationPage themeProgressItems={themeProgressItems} />);
    expect(explorationMapMock.latestProps?.hasActivePanel).toBe(false);

    view.rerender(
      <AppToastProvider>
        <ExplorationPage themeProgressItems={themeProgressItems} isHelpPanelOpen />
      </AppToastProvider>
    );
    expect(explorationMapMock.latestProps?.hasActivePanel).toBe(true);

    view.rerender(
      <AppToastProvider>
        <ExplorationPage themeProgressItems={themeProgressItems} isHelpPanelOpen={false} />
      </AppToastProvider>
    );
    expect(explorationMapMock.latestProps?.hasActivePanel).toBe(false);
  });
});

function renderExplorationPage(ui: ReactElement) {
  return render(<AppToastProvider>{ui}</AppToastProvider>);
}

function createPlaceMarkers(): MapMarkerFeatureCollection {
  return {
    features: [
      {
        geometry: { coordinates: [126.9, 37.5], type: "Point" },
        id: "place-1",
        properties: {
          closedMarkerImage: "blue_closed_box",
          id: "place-1",
          imageUrl: "",
          markerColor: "#1971c2",
          markerImage: "blue_closed_box",
          name: "place-1",
          openMarkerImage: "blue_open_box",
          themeId: "night",
          themeName: "Night",
        },
        type: "Feature",
      },
    ],
    type: "FeatureCollection",
  };
}

function createPlaceMarkerSelection(): ExplorationPlaceMarkerSelection {
  return {
    description: "",
    id: "place-1",
    imageUrl: "",
    markerColor: "#1971c2",
    name: "place-1",
    position: {
      lat: 37.5,
      lng: 126.9,
    },
    themeId: "night",
    themeName: "Night",
  };
}
