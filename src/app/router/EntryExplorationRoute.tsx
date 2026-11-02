import { useEffect, useState, type ReactElement } from "react";

import { APP_MESSAGES } from "@app/i18n/appMessages";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { useLocale } from "@shared/lib/i18n/localeStore";
import {
  EntryExplorationPage,
  getEntryAssetPlace,
  useEntryEditionSelection,
} from "@features/entry-exploration";
import { GuideHelpButton, GuideHelpEntry, GuideHelpPanel, useGuideHelp } from "@features/guide";
import {
  PlaceDetailHeaderMeta,
  PlaceDetailPanel,
  useSeoulEditionPlacesQuery,
  type PlaceDetailCardProps,
} from "@features/places";
import { FLOATING_PANEL_SHEET_OPTIONS, type PanelSnapPoint } from "@shared/ui/responsive-panel";
import { AppIconButton } from "@shared/ui/button";

import closeIcon from "../../assets/icons/close.svg";

import { GUIDE_MESSAGES } from "./guideMessages";
import { SEOUL_EDITION25_GUIDE_TOPIC_ID } from "./guideTopicLinks";

import "./EntryExplorationRoute.css";

const ENTRY_PLACE_INITIAL_SNAP_POINT = FLOATING_PANEL_SHEET_OPTIONS.snapPoints[0];

type EntryPlacePanelProps = {
  place: PlaceDetailCardProps & { selectionYear?: number };
  open: boolean;
  onClose: () => void;
  onSelectionYearHelp: () => void;
};

// 지도 장소 상세와 같은 머리글: 제목 옆 연도 배지, 오른쪽 끝 닫기.
function EntryPlacePanelActions({
  place,
  onClose,
  onSelectionYearHelp,
}: Pick<EntryPlacePanelProps, "place" | "onClose" | "onSelectionYearHelp">): ReactElement {
  const messages = useLocalizedMessages(APP_MESSAGES);

  return (
    <>
      <PlaceDetailHeaderMeta
        selectionYear={place.selectionYear}
        help={
          <GuideHelpButton ariaLabel={messages.selectionYearHelp} onClick={onSelectionYearHelp} />
        }
      />
      <div className="PlaceDetailToolbar">
        <AppIconButton ariaLabel={messages.entryPlaceClose} size="md" onClick={onClose}>
          <img className="EntryPlacePanelCloseIcon" src={closeIcon} alt="" />
        </AppIconButton>
      </div>
    </>
  );
}

function EntryPlacePanel({
  place,
  open,
  onClose,
  onSelectionYearHelp,
}: EntryPlacePanelProps): ReactElement {
  const [entryPlaceSnapPoint, setEntryPlaceSnapPoint] = useState<PanelSnapPoint | null>(
    ENTRY_PLACE_INITIAL_SNAP_POINT
  );

  useEffect(() => {
    if (!open) {
      setEntryPlaceSnapPoint(ENTRY_PLACE_INITIAL_SNAP_POINT);
    }
  }, [open]);

  return (
    <PlaceDetailPanel
      place={place}
      open={open}
      modal={false}
      headerTrailing={
        <EntryPlacePanelActions
          place={place}
          onClose={onClose}
          onSelectionYearHelp={onSelectionYearHelp}
        />
      }
      mobileActiveSnapPoint={entryPlaceSnapPoint}
      onMobileSnapPointChange={setEntryPlaceSnapPoint}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    />
  );
}

export function EntryExplorationRoute(): ReactElement {
  const locale = useLocale();
  const query = useSeoulEditionPlacesQuery();
  const places = useEntryEditionSelection(query.data);
  const guide = useGuideHelp();

  const handleIntroBlocked = () => {
    void query.refetch({ cancelRefetch: false });
  };
  const openHelpHome = () => guide.show({ kind: "home" });
  const openSelectionYearHelp = () =>
    guide.show({ kind: "topic", topicId: SEOUL_EDITION25_GUIDE_TOPIC_ID, via: "questionMark" });

  return (
    <EntryExplorationPage
      places={places}
      onIntroBlocked={handleIntroBlocked}
      onHelpOpen={openHelpHome}
      helpEntry={
        <GuideHelpEntry
          onOpen={openHelpHome}
          onAsk={(question) => guide.show({ kind: "question", question })}
          onInputFocus={guide.ai.prepare}
        />
      }
      renderHelpPanel={(situation) => (
        <GuideHelpPanel
          help={guide}
          messages={GUIDE_MESSAGES[locale]}
          situation={{ screen: "intro", ...situation }}
        />
      )}
      renderPlacePanel={({ placeId, ...props }) => {
        const assetPlace = getEntryAssetPlace(placeId, locale);
        if (assetPlace) {
          return (
            <EntryPlacePanel
              key={placeId}
              place={assetPlace}
              onSelectionYearHelp={openSelectionYearHelp}
              {...props}
            />
          );
        }
        const place = places?.find((candidate) => candidate.id === placeId);
        return place ? (
          <EntryPlacePanel
            key={placeId}
            place={{
              title: place.name,
              description: place.description,
              address: place.address,
              selectionYear: place.selectionYear,
              image: { src: place.imageUrl, alt: place.name },
            }}
            onSelectionYearHelp={openSelectionYearHelp}
            {...props}
          />
        ) : null;
      }}
    />
  );
}
