import type { ReactElement, ReactNode } from "react";

import { getSelectionYearBadgeTone } from "@shared/constants/selectionYearBadge";
import { AppBadge } from "@shared/ui/badge";
import { useResponsivePanelPresentation } from "@shared/ui/responsive-panel";

type PlaceDetailHeaderMetaProps = {
  selectionYear?: number | string;
  // 연도 배지 오른쪽 자리(도움말 "?"). 연도가 없으면 배지와 함께 그리지 않는다.
  help?: ReactNode;
};

export function PlaceDetailHeaderMeta({
  selectionYear,
  help,
}: PlaceDetailHeaderMetaProps): ReactElement | null {
  const presentation = useResponsivePanelPresentation();
  if (selectionYear === undefined) return null;

  return (
    <div className="PlaceDetailMeta">
      <AppBadge
        size={presentation === "bottom-sheet" ? "number-sm" : "number-md"}
        tone={getSelectionYearBadgeTone(selectionYear)}
        variant="solid"
        textPolicy="singleLine"
      >
        {selectionYear}
      </AppBadge>
      {help}
    </div>
  );
}
