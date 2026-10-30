import type { ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppBadge, type AppBadgeSize } from "@shared/ui/badge";

import { EXPLORATION_MESSAGES } from "../config/explorationMessages";

export type ExplorationDistrictStatusBadgeProps = {
  districtName: string;
  size?: AppBadgeSize;
};

export function ExplorationDistrictStatusBadge({
  districtName,
  size = "md",
}: ExplorationDistrictStatusBadgeProps): ReactElement {
  const messages = useLocalizedMessages(EXPLORATION_MESSAGES);

  return (
    <AppBadge
      ariaLabel={messages.districtBadge(districtName)}
      size={size}
      tone="neutral"
      variant="solid"
      textPolicy="singleLine"
    >
      {districtName}
    </AppBadge>
  );
}
