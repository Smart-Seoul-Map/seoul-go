import type { CSSProperties } from "react";

import { assetUrl } from "@shared/lib/asset/assetUrl";

type ExplorationPlaceCardPalette = CSSProperties;

export function getExplorationPlaceCardPalette(themeId: string): ExplorationPlaceCardPalette {
  if (themeId === "1725252918740") {
    return {
      "--exploration-place-card-accent": "#d79d27",
      "--exploration-place-card-header-bg": "#1d1712",
      "--exploration-place-card-header-ink": "#ffd66a",
      "--exploration-place-card-title-ink": "#fff1b8",
      "--exploration-place-card-body-frame-bg": "#050403",
      "--exploration-place-card-panel-bg": "#0c0a08",
      "--exploration-place-card-panel-bg-weak": "#15110d",
      "--exploration-place-card-panel-frame-bg": "#d79d27",
      "--exploration-place-card-panel-line": "#d79d27",
      "--exploration-place-card-ink": "#0c0a08",
      "--exploration-place-card-footer-bg": "#d79d27",
      "--exploration-place-card-footer-ink": "#111111",
      "--exploration-place-card-card-bg-weak": "#d79d27",
      "--exploration-place-card-character-image": `url('${assetUrl("images/seoul-characters/moo.png")}')`,
      "--exploration-place-card-character-width-mobile": "82px",
      "--exploration-place-card-character-width-pc": "131.2px",
      "--exploration-place-card-character-bottom-mobile": "-24px",
      "--exploration-place-card-character-bottom-pc": "-38.4px",
    } as ExplorationPlaceCardPalette;
  }

  if (themeId === "100032") {
    return {
      "--exploration-place-card-accent": "#c33f2e",
      "--exploration-place-card-header-bg": "#F36851",
      "--exploration-place-card-header-ink": "#2a1812",
      "--exploration-place-card-title-ink": "#2a1812",
      "--exploration-place-card-body-frame-bg": "#F6D8BE",
      "--exploration-place-card-panel-bg": "#F36851",
      "--exploration-place-card-panel-bg-weak": "#FFB095",
      "--exploration-place-card-panel-frame-bg": "#b34c3c",
      "--exploration-place-card-panel-line": "#c33f2e",
      "--exploration-place-card-ink": "#2a1812",
      "--exploration-place-card-footer-bg": "#FD6737",
      "--exploration-place-card-footer-ink": "#1f1510",
      "--exploration-place-card-card-bg-weak": "#FD6737",
      "--exploration-place-card-character-image": `url('${assetUrl("images/seoul-characters/hachi.png")}')`,
      "--exploration-place-card-character-width-mobile": "84px",
      "--exploration-place-card-character-width-pc": "134.4px",
      "--exploration-place-card-character-bottom-mobile": "-26px",
      "--exploration-place-card-character-bottom-pc": "-41.6px",
    } as ExplorationPlaceCardPalette;
  }

  if (themeId === "1741228380725") {
    return {
      "--exploration-place-card-accent": "#8c38d8",
      "--exploration-place-card-header-bg": "#ae56e4",
      "--exploration-place-card-header-ink": "#1d1427",
      "--exploration-place-card-title-ink": "#1d1427",
      "--exploration-place-card-body-frame-bg": "#ead6ff",
      "--exploration-place-card-panel-bg": "#a52cf0",
      "--exploration-place-card-panel-bg-weak": "#d9b2ff",
      "--exploration-place-card-panel-frame-bg": "#7b2cbf",
      "--exploration-place-card-panel-line": "#8c38d8",
      "--exploration-place-card-ink": "#1d1427",
      "--exploration-place-card-footer-bg": "#9b38d8",
      "--exploration-place-card-footer-ink": "#fff0c8",
      "--exploration-place-card-card-bg-weak": "#9b38d8",
      "--exploration-place-card-character-image": `url('${assetUrl("images/seoul-characters/hou.png")}')`,
      "--exploration-place-card-character-width-mobile": "82px",
      "--exploration-place-card-character-width-pc": "131.2px",
      "--exploration-place-card-character-bottom-mobile": "-25px",
      "--exploration-place-card-character-bottom-pc": "-40px",
    } as ExplorationPlaceCardPalette;
  }

  if (themeId === "1777251935025") {
    return {
      "--exploration-place-card-accent": "#147ddc",
      "--exploration-place-card-header-bg": "#147ddc",
      "--exploration-place-card-header-ink": "#eaf6ff",
      "--exploration-place-card-title-ink": "#eaf6ff",
      "--exploration-place-card-body-frame-bg": "#c0d2e4",
      "--exploration-place-card-panel-bg": "#258bf1",
      "--exploration-place-card-panel-bg-weak": "#b0d5fa",
      "--exploration-place-card-panel-frame-bg": "#147ddc",
      "--exploration-place-card-panel-line": "#147ddc",
      "--exploration-place-card-ink": "#2a1812",
      "--exploration-place-card-footer-bg": "#147ddc",
      "--exploration-place-card-footer-ink": "#eaf6ff",
      "--exploration-place-card-card-bg-weak": "#147ddc",
      "--exploration-place-card-character-image": `url('${assetUrl("images/seoul-characters/young.png")}')`,
      "--exploration-place-card-character-width-mobile": "92px",
      "--exploration-place-card-character-width-pc": "147.2px",
      "--exploration-place-card-character-bottom-mobile": "-20px",
      "--exploration-place-card-character-bottom-pc": "-32px",
    } as ExplorationPlaceCardPalette;
  }

  return {
    "--exploration-place-card-accent": "#d58a42",
    "--exploration-place-card-header-bg": "#EEA47E",
    "--exploration-place-card-header-ink": "#2b1c0d",
    "--exploration-place-card-title-ink": "#2b1c0d",
    "--exploration-place-card-body-frame-bg": "#FAF1DA",
    "--exploration-place-card-panel-bg": "#F7D0A0",
    "--exploration-place-card-panel-bg-weak": "#FFE6C3",
    "--exploration-place-card-panel-frame-bg": "#746344",
    "--exploration-place-card-panel-line": "#746344",
    "--exploration-place-card-ink": "#2b1c0d",
    "--exploration-place-card-footer-bg": "#F7D580",
    "--exploration-place-card-footer-ink": "#2b1c0d",
    "--exploration-place-card-card-bg-weak": "#F7D580",
    "--exploration-place-card-character-image": `url('${assetUrl("images/seoul-characters/joo.png")}')`,
    "--exploration-place-card-character-width-mobile": "80px",
    "--exploration-place-card-character-width-pc": "128px",
    "--exploration-place-card-character-bottom-mobile": "-24px",
    "--exploration-place-card-character-bottom-pc": "-38.4px",
  } as ExplorationPlaceCardPalette;
}
