// MapLibre marker data needs concrete color strings; DOM UI can use the paired CSS tokens.
export const PLACE_THEME_MARKERS = {
  RED: {
    markerColor: "#c92a2a",
    markerColorToken: "--sg-place-theme-red",
  },
  PURPLE: {
    markerColor: "#7b2cbf",
    markerColorToken: "--sg-place-theme-purple",
  },
  BLUE: {
    markerColor: "#1971c2",
    markerColorToken: "--sg-place-theme-blue",
  },
  BLACK: {
    markerColor: "#212529",
    markerColorToken: "--sg-place-theme-black",
  },
  YELLOW: {
    markerColor: "#e6a100",
    markerColorToken: "--sg-place-theme-yellow",
  },
} as const;
