import { expect, test } from "vitest";

import { ENTRY_TEST_PLACES } from "../testing/entryEditionFixtures";
import {
  ENTRY_ASSET_PLACE_ARRIVAL_RADIUS,
  ENTRY_ASSET_PLACE_IDS,
  ENTRY_ASSET_PLACES,
  ENTRY_ASSET_PLACES_BY_LOCALE,
  ENTRY_HANOK_PLACE,
  getEntryAssetPlace,
} from "./entryAssetPlaces";
import { ENTRY_EXPLORATION_SCENERY_OBJECTS } from "./entryExplorationSceneryObjects";
import { ENTRY_MESSAGES_EN } from "./entryMessages.en";
import { isEntryNumberRewardPlaceId } from "./entryNumberRewardConfig";

test("keeps the hanok panel unchanged and gives waterfront and store their own map links", () => {
  expect(ENTRY_ASSET_PLACE_IDS).toEqual(["hanok", "waterfront", "store"]);
  expect(ENTRY_ASSET_PLACE_ARRIVAL_RADIUS).toBe(4);
  expect(getEntryAssetPlace("hanok")).toBe(ENTRY_HANOK_PLACE);
  expect(ENTRY_HANOK_PLACE).toEqual({
    title: "한옥체험",
    description:
      "서울의 공공한옥과 한옥체험 정보를 만나보세요. 스마트서울맵에서 공공한옥 위치와 방문 시 유의사항을 확인할 수 있어요.",
    externalLink: {
      label: "한옥체험 지도 보기",
      href: "https://map.seoul.go.kr/smgis2/short/6P5oo",
    },
  });
  expect(getEntryAssetPlace("waterfront")).toMatchObject({
    title: "서울물빛나루",
    externalLink: {
      label: "서울물빛나루 지도 보기",
      href: "https://map.seoul.go.kr/smgis2/short/6PJUP",
    },
  });
  expect(getEntryAssetPlace("store")).toMatchObject({
    title: "서울마음편의점",
    externalLink: {
      label: "서울마음편의점 지도 보기",
      href: "https://map.seoul.go.kr/smgis2/short/6PiAJ",
    },
  });
  for (const placeId of ENTRY_ASSET_PLACE_IDS) {
    // Like hanok, the panels show the image placeholder and no address.
    expect(getEntryAssetPlace(placeId)).not.toHaveProperty("image");
    expect(getEntryAssetPlace(placeId)).not.toHaveProperty("address");
  }
});

test("keeps Korean place names on the English screen and takes descriptions and link labels from the English dictionary", () => {
  for (const placeId of ENTRY_ASSET_PLACE_IDS) {
    const korean = getEntryAssetPlace(placeId, "ko")!;
    const english = getEntryAssetPlace(placeId, "en")!;

    expect(english.title).toBe(korean.title);
    expect(english.externalLink.href).toBe(korean.externalLink.href);
    expect(english.description).toBe(ENTRY_MESSAGES_EN.assetPlaces[placeId].description);
    expect(english.externalLink.label).toBe(ENTRY_MESSAGES_EN.assetPlaces[placeId].mapLinkLabel);
    expect(getEntryAssetPlace(placeId, "en")).toBe(ENTRY_ASSET_PLACES_BY_LOCALE.en[placeId]);
  }
  expect(getEntryAssetPlace("hanok", "en")?.title).toBe("한옥체험");
  expect(ENTRY_ASSET_PLACES_BY_LOCALE.ko).toBe(ENTRY_ASSET_PLACES);
  expect(getEntryAssetPlace(ENTRY_TEST_PLACES[0].id, "en")).toBeNull();
});

test("matches every asset to an intro scenery sprite without touching edition places or rewards", () => {
  const sceneryKeys: readonly string[] = ENTRY_EXPLORATION_SCENERY_OBJECTS.map(({ key }) => key);
  for (const placeId of ENTRY_ASSET_PLACE_IDS) {
    expect(sceneryKeys).toContain(placeId);
    expect(isEntryNumberRewardPlaceId(placeId)).toBe(false);
  }
  expect(getEntryAssetPlace(ENTRY_TEST_PLACES[0].id)).toBeNull();
});
