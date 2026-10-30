import type { ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppBadge, type AppBadgeSize } from "@shared/ui/badge";

import { EXPLORATION_MESSAGES } from "../config/explorationMessages";

export type ExplorationThemePlaceCountBadgeProps = {
  name: string;
  size?: AppBadgeSize;
  totalCount: number;
  visitedCount: number;
};

export function ExplorationThemePlaceCountBadge({
  name,
  size = "md",
  totalCount,
  visitedCount,
}: ExplorationThemePlaceCountBadgeProps): ReactElement {
  const messages = useLocalizedMessages(EXPLORATION_MESSAGES);

  return (
    <AppBadge
      ariaLabel={messages.themeBadge(name, visitedCount, totalCount)}
      size={size}
      variant="surface"
      textPolicy="singleLine"
    >
      <span>{name}</span>{" "}
      <span>
        {visitedCount}/{totalCount}
      </span>
    </AppBadge>
  );
}
