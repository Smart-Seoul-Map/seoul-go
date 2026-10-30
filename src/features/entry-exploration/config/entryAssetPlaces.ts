import { DEFAULT_LOCALE, type Locale } from "@shared/lib/i18n/locale";

import { ENTRY_MESSAGES } from "./entryMessages";

export const ENTRY_ASSET_PLACE_ARRIVAL_RADIUS = 4;

// Keys match the intro atlas frame keys (`entry-scenery-<key>`).
// 이름(title)은 고유명사라 어느 언어에서나 한국어 그대로 쓴다. 설명·지도 링크 라벨은 사전에서 붙인다.
const ENTRY_ASSET_PLACE_SOURCES = {
  hanok: { title: "한옥체험", href: "https://map.seoul.go.kr/smgis2/short/6P5oo" },
  waterfront: { title: "서울물빛나루", href: "https://map.seoul.go.kr/smgis2/short/6PJUP" },
  store: { title: "서울마음편의점", href: "https://map.seoul.go.kr/smgis2/short/6PiAJ" },
} as const;

export type EntryAssetPlaceId = keyof typeof ENTRY_ASSET_PLACE_SOURCES;
export type EntryAssetPlace = {
  readonly title: string;
  readonly description: string;
  readonly externalLink: { readonly label: string; readonly href: string };
};
type EntryAssetPlaces = Readonly<Record<EntryAssetPlaceId, EntryAssetPlace>>;

function createEntryAssetPlace(placeId: EntryAssetPlaceId, locale: Locale): EntryAssetPlace {
  const { title, href } = ENTRY_ASSET_PLACE_SOURCES[placeId];
  const { description, mapLinkLabel } = ENTRY_MESSAGES[locale].assetPlaces[placeId];

  return { title, description, externalLink: { label: mapLinkLabel, href } };
}

function createEntryAssetPlaces(locale: Locale): EntryAssetPlaces {
  return {
    hanok: createEntryAssetPlace("hanok", locale),
    waterfront: createEntryAssetPlace("waterfront", locale),
    store: createEntryAssetPlace("store", locale),
  };
}

export const ENTRY_ASSET_PLACES_BY_LOCALE: Readonly<Record<Locale, EntryAssetPlaces>> = {
  ko: createEntryAssetPlaces("ko"),
  en: createEntryAssetPlaces("en"),
};

// 편집기(app/dev)와 기존 테스트·도움말 합성이 쓰는 한국어 묶음. 이름과 모양은 예전과 같다.
export const ENTRY_ASSET_PLACES = ENTRY_ASSET_PLACES_BY_LOCALE.ko;

function isEntryAssetPlaceId(placeId: string): placeId is EntryAssetPlaceId {
  return Object.hasOwn(ENTRY_ASSET_PLACE_SOURCES, placeId);
}

export const ENTRY_ASSET_PLACE_IDS: readonly EntryAssetPlaceId[] =
  Object.keys(ENTRY_ASSET_PLACE_SOURCES).filter(isEntryAssetPlaceId);

export function getEntryAssetPlace(
  placeId: string,
  locale: Locale = DEFAULT_LOCALE
): EntryAssetPlace | null {
  return isEntryAssetPlaceId(placeId) ? ENTRY_ASSET_PLACES_BY_LOCALE[locale][placeId] : null;
}

export const ENTRY_HANOK_PLACE_ID = "hanok" satisfies EntryAssetPlaceId;
export const ENTRY_HANOK_PLACE = ENTRY_ASSET_PLACES[ENTRY_HANOK_PLACE_ID];
