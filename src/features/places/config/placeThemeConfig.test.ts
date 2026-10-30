import { describe, expect, test } from "vitest";

import {
  SEOUL_EDITION25_THEME_ID,
  SMART_SEOUL_PLACE_THEME_IDS,
  SMART_SEOUL_PLACE_THEMES,
  getPlaceThemeDisplayName,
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
      SMART_SEOUL_PLACE_THEMES.map(
        ({ markerColor, markerColorToken, closedBoxImage, openBoxImage }) => ({
          markerColor,
          markerColorToken,
          closedBoxImage,
          openBoxImage,
        })
      )
    ).toEqual([
      {
        markerColor: "#c92a2a",
        markerColorToken: "--sg-place-theme-red",
        closedBoxImage: "red_closed_box",
        openBoxImage: "red_open_box",
      },
      {
        markerColor: "#7b2cbf",
        markerColorToken: "--sg-place-theme-purple",
        closedBoxImage: "purple_closed_box",
        openBoxImage: "purple_open_box",
      },
      {
        markerColor: "#1971c2",
        markerColorToken: "--sg-place-theme-blue",
        closedBoxImage: "blue_closed_box",
        openBoxImage: "blue_open_box",
      },
      {
        markerColor: "#212529",
        markerColorToken: "--sg-place-theme-black",
        closedBoxImage: "black_closed_box",
        openBoxImage: "black_open_box",
      },
      {
        markerColor: "#e6a100",
        markerColorToken: "--sg-place-theme-yellow",
        closedBoxImage: "yellow_closed_box",
        openBoxImage: "yellow_open_box",
      },
      {
        markerColor: "#1971c2",
        markerColorToken: "--sg-place-theme-blue",
        closedBoxImage: "blue_closed_box",
        openBoxImage: "blue_open_box",
      },
    ]);
  });

  test("테마 ID로 표시 이름과 색상을 찾는다", () => {
    expect(getSmartSeoulPlaceTheme("100575")).toEqual({
      id: "100575",
      markerModelUrl: "/models/markers/100575.glb",
      markerModelYawDegrees: -90,
      name: "오래가게",
      nameEn: "Oraegage",
      markerColor: "#e6a100",
      markerColorToken: "--sg-place-theme-yellow",
      closedBoxImage: "yellow_closed_box",
      openBoxImage: "yellow_open_box",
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

  test("모든 테마에 한글 없는 영어 표시 이름이 있다", () => {
    for (const theme of SMART_SEOUL_PLACE_THEMES) {
      expect(theme.nameEn.trim(), theme.id).not.toBe("");
      expect(theme.nameEn, theme.id).not.toMatch(/[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/);
    }
  });

  test("화면 언어에 맞는 테마 이름을 고르고, 모르는 테마는 undefined다", () => {
    expect(getPlaceThemeDisplayName(SEOUL_EDITION25_THEME_ID, "ko")).toBe("서울에디션25");
    expect(getPlaceThemeDisplayName(SEOUL_EDITION25_THEME_ID, "en")).toBe("Seoul Edition 25");
    expect(getPlaceThemeDisplayName("100575", "en")).toBe("Oraegage");
    expect(getPlaceThemeDisplayName("unknown-theme", "ko")).toBeUndefined();
    expect(getPlaceThemeDisplayName("unknown-theme", "en")).toBeUndefined();
  });
});
