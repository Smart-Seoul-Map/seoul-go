import type { ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import type { OffscreenMarkerIndicator } from "../application/explorationOffscreenMarkers";
import { EXPLORATION_MESSAGES } from "../config/explorationMessages";
import "./ExplorationOffscreenIndicators.css";

type ExplorationOffscreenIndicatorsProps = {
  indicators: readonly OffscreenMarkerIndicator[];
};

export function ExplorationOffscreenIndicators({
  indicators,
}: ExplorationOffscreenIndicatorsProps): ReactElement {
  const messages = useLocalizedMessages(EXPLORATION_MESSAGES);

  return (
    <div className="ExplorationOffscreenIndicators">
      {indicators.map(({ angleRadians, id, name, x, y }) => (
        <div
          key={id}
          className="ExplorationOffscreenIndicator"
          role="img"
          aria-label={messages.offscreen(name)}
          style={{ left: x, top: y }}
        >
          <svg
            className="ExplorationOffscreenIndicatorArrow"
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
            style={{ transform: `rotate(${angleRadians}rad)` }}
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </div>
      ))}
    </div>
  );
}
