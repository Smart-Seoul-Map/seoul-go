import type { ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { EXPLORATION_MESSAGES } from "../config/explorationMessages";
import { ExplorationMapCallout } from "./ExplorationMapCallout";
import "./linked-places.css";

type InitialMapCalloutProps = {
  isCharacterMoving?: boolean;
};

export function InitialMapCallout({ isCharacterMoving }: InitialMapCalloutProps): ReactElement {
  const messages = useLocalizedMessages(EXPLORATION_MESSAGES).callout.initial;

  return (
    <ExplorationMapCallout
      className="LinkedPlacesCallout"
      tone="informative"
      role="status"
      prefixIcon="!"
      isCharacterMoving={isCharacterMoving}
      description={
        <>
          <span>{messages.message}</span>
          <span>{messages.description}</span>
        </>
      }
    />
  );
}
