import { useMemo } from "react";

import type { DistrictExplorationTarget } from "@features/exploration";
import {
  createSeoulEdition25MapContent,
  filterSmartSeoulPlacesByDistrict,
  getPlaceThemeDisplayName,
  useSeoulEditionPlacesQuery,
  type PlaceThemeProgressItem,
  type SmartSeoulThemePlace,
} from "@features/places";
import { useLocale } from "@shared/lib/i18n/localeStore";
import type { MapMarkerFeatureCollection } from "@shared/lib/maplibre/mapMarkerFeature";

export type ExplorationRoutePlacesResult = {
  isError: boolean;
  isLoading: boolean;
  isSuccess: boolean;
  placeMarkers: MapMarkerFeatureCollection;
  places: SmartSeoulThemePlace[];
  themeProgressItems: PlaceThemeProgressItem[];
};

export function useDistrictExplorationRoutePlaces(
  target: DistrictExplorationTarget | null
): ExplorationRoutePlacesResult {
  const locale = useLocale();
  const placesQuery = useSeoulEditionPlacesQuery();
  const sourcePlaces = placesQuery.data ?? [];
  const places = useMemo(
    () =>
      target
        ? filterSmartSeoulPlacesByDistrict(sourcePlaces, target.districtName)
        : [...sourcePlaces],
    [sourcePlaces, target]
  );
  const mapContent = useMemo(() => createSeoulEdition25MapContent(places), [places]);
  // 테마 배지 이름만 화면 언어를 따른다. 지도 마커(placeMarkers)는 언어가 바뀌어도 다시 만들지 않는다.
  const themeProgressItems = useMemo(
    () =>
      mapContent.themeProgressItems.map((item) => ({
        ...item,
        name: getPlaceThemeDisplayName(item.id, locale) ?? item.name,
      })),
    [mapContent.themeProgressItems, locale]
  );

  return {
    isError: placesQuery.isError,
    isLoading: placesQuery.isLoading,
    isSuccess: placesQuery.isSuccess,
    placeMarkers: mapContent.placeMarkers,
    themeProgressItems,
    places,
  };
}
