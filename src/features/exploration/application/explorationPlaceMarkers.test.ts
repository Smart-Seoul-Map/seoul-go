import { describe, expect, it } from "vitest";

import { getExplorationPlaceMarkerSelection } from "./explorationPlaceMarkers";

describe("getExplorationPlaceMarkerSelection", () => {
  it("returns card data only when required marker fields exist", () => {
    expect(
      getExplorationPlaceMarkerSelection({
        geometry: { coordinates: [126.9, 37.5] },
        properties: {
          id: "place-1",
          imageUrl: "https://example.com/place.jpg",
          markerColor: "#c92a2a",
          name: "Place",
          themeId: "100032",
          themeName: "Theme",
        },
      })
    ).toEqual({
      id: "place-1",
      description: "",
      imageUrl: "https://example.com/place.jpg",
      markerColor: "#c92a2a",
      name: "Place",
      position: { lat: 37.5, lng: 126.9 },
      themeId: "100032",
      themeName: "Theme",
    });

    expect(getExplorationPlaceMarkerSelection({ properties: { id: "place-1" } })).toBeNull();
  });
});
