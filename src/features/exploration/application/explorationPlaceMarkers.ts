type FeatureWithPlaceMarkerSelection = {
  geometry?: {
    coordinates?: unknown;
  } | null;
  properties?: {
    id?: unknown;
    imageUrl?: unknown;
    description?: unknown;
    selectionYear?: unknown;
    markerColor?: unknown;
    name?: unknown;
    themeId?: unknown;
    themeName?: unknown;
  } | null;
};

export type ExplorationPlaceMarkerSelection = {
  id: string;
  imageUrl: string;
  description: string;
  selectionYear?: number;
  markerColor: string;
  name: string;
  position: {
    lat: number;
    lng: number;
  };
  themeId: string;
  themeName: string;
};

export function getExplorationPlaceMarkerSelection(
  feature?: FeatureWithPlaceMarkerSelection
): ExplorationPlaceMarkerSelection | null {
  const id = readString(feature?.properties?.id);
  const name = readString(feature?.properties?.name);
  const themeId = readString(feature?.properties?.themeId);
  const themeName = readString(feature?.properties?.themeName);
  const markerColor = readString(feature?.properties?.markerColor);
  const imageUrl = readString(feature?.properties?.imageUrl);
  const coordinates = feature?.geometry?.coordinates;

  if (
    !id ||
    !name ||
    !themeId ||
    !themeName ||
    !markerColor ||
    !Array.isArray(coordinates) ||
    coordinates.length < 2
  ) {
    return null;
  }

  const [lng, lat] = coordinates;

  if (typeof lng !== "number" || typeof lat !== "number") {
    return null;
  }

  return {
    id,
    imageUrl,
    description: readString(feature?.properties?.description),
    selectionYear:
      typeof feature?.properties?.selectionYear === "number"
        ? feature.properties.selectionYear
        : undefined,
    markerColor,
    name,
    position: {
      lat,
      lng,
    },
    themeId,
    themeName,
  };
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}
