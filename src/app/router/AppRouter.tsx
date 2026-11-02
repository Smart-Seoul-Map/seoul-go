import { useMemo, type ReactElement } from "react";
import {
  Navigate,
  RouterProvider,
  createBrowserRouter,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { App } from "@app/App";
import { PATH, parseExplorationSpawnCenter } from "@shared/constants/path";
import { getSeoulDistrictById, getSeoulDistrictDisplayName } from "@shared/constants/seoulDistrict";
import { useLocale } from "@shared/lib/i18n/localeStore";

import { StampCoursePanel, StampCourseSummary } from "@features/course";
import {
  ExplorationPage,
  LinkedPlacesPanel,
  createDistrictExplorationTarget,
  parseDistrictExplorationTargetIdParam,
  type DistrictExplorationTarget,
  type ExplorationPlacePanelProps as ExplorationPlacePanelRenderProps,
  type ExplorationPanelLifecycleProps,
} from "@features/exploration";
import {
  GuideHelpButton,
  GuideHelpEntry,
  GuideHelpPanel,
  useGuideHelp,
  type GuideSituation,
  type GuideTopicId,
} from "@features/guide";
import { getPlaceThemeDisplayName } from "@features/places";

import { useDistrictExplorationRoutePlaces } from "./useExplorationRoutePlaces";
import { useAddExplorationPlaceToCourse } from "./useAddExplorationPlaceToCourse";
import { EntryExplorationRoute } from "./EntryExplorationRoute";
import { ExplorationPlacePanel } from "./ExplorationPlacePanel";
import { useLinkedPlaceExploration } from "./useLinkedPlaceExploration";
import { ExplorationMapNotice } from "./ExplorationMapNotice";
import { GUIDE_MESSAGES } from "./guideMessages";
import {
  SEOUL_EDITION25_GUIDE_TOPIC_ID,
  findThemeGuideTopicId,
  getThemeHelpLabel,
} from "./guideTopicLinks";

const explorationPageSlots = {
  renderMapFooter: (onOpenCourse: () => void) => <StampCourseSummary onOpen={onOpenCourse} />,
  renderCoursePanel: (props: ExplorationPanelLifecycleProps) => <StampCoursePanel {...props} />,
};

const MAP_GUIDE_SITUATION = { screen: "map" } as const satisfies GuideSituation;

type ExplorationRouteProps = {
  target?: DistrictExplorationTarget | null;
};

function ExplorationRoute({ target = null }: ExplorationRouteProps): ReactElement {
  return <DistrictExplorationRouteContent target={target} />;
}

type DistrictExplorationRouteContentProps = {
  target: DistrictExplorationTarget | null;
};

function DistrictExplorationRouteContent({
  target,
}: DistrictExplorationRouteContentProps): ReactElement {
  const locale = useLocale();
  const [searchParams] = useSearchParams();
  const initialCenter = useMemo(
    () => parseExplorationSpawnCenter(searchParams) ?? target?.center,
    [searchParams, target?.center]
  );
  const handleAddPlaceToCourse = useAddExplorationPlaceToCourse();
  const { placeMarkers, themeProgressItems, places, isSuccess } =
    useDistrictExplorationRoutePlaces(target);
  const linked = useLinkedPlaceExploration(places);
  // 근처 추천 카드의 테마 이름만 화면 언어로 바꾼다(장소 데이터는 그대로).
  const linkedPlaces = useMemo(
    () =>
      linked.places.map((place) => ({
        ...place,
        themeName: getPlaceThemeDisplayName(place.themeId, locale) ?? place.themeName,
      })),
    [linked.places, locale]
  );
  // 구 이름 배지는 표시용 이름을 쓴다. target.districtName(한국어)은 장소 필터 키라 그대로 둔다.
  const district = target ? getSeoulDistrictById(target.districtId) : null;
  const districtName = district
    ? getSeoulDistrictDisplayName(district, locale)
    : target?.districtName;
  const guide = useGuideHelp();
  const openGuideTopic = (topicId: GuideTopicId) =>
    guide.show({ kind: "topic", topicId, via: "questionMark" });
  // 주제가 있는 테마에만 "?"를 그린다.
  const renderThemeHelp = (themeId: string, themeName: string) => {
    const topicId = findThemeGuideTopicId(themeId);

    return topicId ? (
      <GuideHelpButton
        ariaLabel={getThemeHelpLabel(themeName, locale)}
        onClick={() => openGuideTopic(topicId)}
      />
    ) : null;
  };

  return (
    <>
      <ExplorationPage
        districtId={target?.districtId}
        {...explorationPageSlots}
        renderPlacePanel={(props: ExplorationPlacePanelRenderProps) => (
          <ExplorationPlacePanel
            key={props.place.id}
            {...props}
            onSelectionYearHelp={() => openGuideTopic(SEOUL_EDITION25_GUIDE_TOPIC_ID)}
          />
        )}
        helpEntry={
          <GuideHelpEntry
            onOpen={() => guide.show({ kind: "home" })}
            onAsk={(question) => guide.show({ kind: "question", question })}
            onInputFocus={guide.ai.prepare}
          />
        }
        isHelpPanelOpen={guide.isOpen}
        renderThemeHelp={(theme) => renderThemeHelp(theme.id, theme.name)}
        districtName={districtName}
        initialCenter={initialCenter}
        onAddPlaceToCourse={handleAddPlaceToCourse}
        placeMarkers={placeMarkers}
        placeMarkerPresentation="image-year"
        linkedPlaceMarkers={linked.markers}
        hasLinkedPlaceReference={linked.selected !== null}
        onActivateLinkedPlaces={linked.activate}
        renderMapNotice={({ isCharacterMoving }) => (
          <ExplorationMapNotice
            initialPlacesReady={isSuccess && places.length > 0}
            isCharacterMoving={isCharacterMoving}
            linked={linked}
          />
        )}
        renderLinkedPlacesPanel={(lifecycle) => (
          <LinkedPlacesPanel
            {...lifecycle}
            references={linked.references}
            selected={linked.selected}
            places={linkedPlaces}
            isLoading={linked.isLoading}
            isError={linked.isError}
            onSelect={linked.select}
            onRetry={linked.retry}
            renderThemeHelp={(place) => renderThemeHelp(place.themeId, place.themeName)}
          />
        )}
        themeProgressItems={themeProgressItems}
      />
      <GuideHelpPanel
        help={guide}
        messages={GUIDE_MESSAGES[locale]}
        situation={MAP_GUIDE_SITUATION}
      />
    </>
  );
}

function DistrictExplorationRoute(): ReactElement {
  const { districtId } = useParams();
  const parsedDistrictId = parseDistrictExplorationTargetIdParam(districtId);
  const district = parsedDistrictId ? getSeoulDistrictById(parsedDistrictId) : null;

  if (!district) {
    return <Navigate to={PATH.HOME} replace />;
  }

  return <ExplorationRoute key={district.id} target={createDistrictExplorationTarget(district)} />;
}

const appRouter = createBrowserRouter([
  {
    path: PATH.HOME,
    element: <App />,
    children: [
      {
        index: true,
        element: <EntryExplorationRoute />,
      },
      {
        path: PATH.DISTRICT_EXPLORATION,
        element: <DistrictExplorationRoute />,
      },
      {
        path: PATH.EXPLORATION,
        element: <ExplorationRoute />,
      },
      {
        path: "*",
        element: <Navigate to={PATH.HOME} replace />,
      },
    ],
  },
]);

export function AppRouter(): ReactElement {
  return <RouterProvider router={appRouter} />;
}
