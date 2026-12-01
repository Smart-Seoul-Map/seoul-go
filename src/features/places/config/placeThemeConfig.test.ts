import { describe, expect, test } from "vitest";

import {
  SMART_SEOUL_PLACE_THEME_IDS,
  SMART_SEOUL_PLACE_THEMES,
  getSmartSeoulPlaceTheme,
} from "./placeThemeConfig";

describe("Smart Seoul 장소 테마 설정", () => {
  test("지원하는 6개 테마와 공통 마커 색상을 순서대로 제공한다", () => {
    expect(SMART_SEOUL_PLACE_THEME_IDS).toEqual([
      "100032",
      "1741228380725",
      "1777251935025",
      "1725252918740",
      "100575",
      "1786321258890",
    ]);
    expect(
      SMART_SEOUL_PLACE_THEMES.map(({ markerColor, markerColorToken }) => ({
        markerColor,
        markerColorToken,
      }))
    ).toEqual([
      {
        markerColor: "#c92a2a",
        markerColorToken: "--sg-place-theme-red",
      },
      {
        markerColor: "#7b2cbf",
        markerColorToken: "--sg-place-theme-purple",
      },
      {
        markerColor: "#1971c2",
        markerColorToken: "--sg-place-theme-blue",
      },
      {
        markerColor: "#212529",
        markerColorToken: "--sg-place-theme-black",
      },
      {
        markerColor: "#e6a100",
        markerColorToken: "--sg-place-theme-yellow",
      },
      {
        markerColor: "#1971c2",
        markerColorToken: "--sg-place-theme-blue",
      },
    ]);
  });

  test("테마 ID로 표시 이름과 색상을 찾는다", () => {
    expect(getSmartSeoulPlaceTheme("100575")).toEqual({
      id: "100575",
      markerModelUrl: "/models/markers/100575.glb",
      markerModelYawDegrees: -90,
      name: "오래가게",
      markerColor: "#e6a100",
      markerColorToken: "--sg-place-theme-yellow",
    });
  });

  test("연계 5개 테마에만 테마 ID 기반 GLB 마커 모델 경로를 둔다", () => {
    expect(
      SMART_SEOUL_PLACE_THEMES.map((theme) => [
        theme.id,
        "markerModelUrl" in theme ? theme.markerModelUrl : undefined,
      ])
    ).toEqual([
      ["100032", "/models/markers/100032.glb"],
      ["1741228380725", "/models/markers/1741228380725.glb"],
      ["1777251935025", "/models/markers/1777251935025.glb"],
      ["1725252918740", "/models/markers/1725252918740.glb"],
      ["100575", "/models/markers/100575.glb"],
      ["1786321258890", undefined],
    ]);
  });
});
