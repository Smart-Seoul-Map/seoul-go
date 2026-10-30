import type { ReactElement } from "react";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { EXPLORATION_MESSAGES } from "../config/explorationMessages";
import type { LinkedPlaceReference } from "../domain/linkedPlaceReference";
import { ExplorationMapCallout } from "./ExplorationMapCallout";
import "./linked-places.css";

type LinkedPlacesCalloutProps = {
  selected: LinkedPlaceReference;
  isCharacterMoving?: boolean;
};

export function LinkedPlacesCallout({
  selected,
  isCharacterMoving,
}: LinkedPlacesCalloutProps): ReactElement {
  const messages = useLocalizedMessages(EXPLORATION_MESSAGES).callout.linked;

  return (
    <ExplorationMapCallout
      className="LinkedPlacesCallout"
      tone="informative"
      role="status"
      prefixIcon="!"
      expandKey={selected.id}
      isCharacterMoving={isCharacterMoving}
      description={
        <>
          <span>{messages.message}</span>
          <span>{messages.reference(selected.name)}</span>
        </>
      }
    />
  );
}
