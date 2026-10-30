import type { ReactElement } from "react";

import { getSeoulDistrictById, getSeoulDistrictDisplayName } from "@shared/constants/seoulDistrict";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { useLocale } from "@shared/lib/i18n/localeStore";
import { AppBadge } from "@shared/ui/badge";
import { AppBox } from "@shared/ui/box";
import { AppButton, AppIconButton } from "@shared/ui/button";
import { AppStack } from "@shared/ui/layout";
import { useIsMobileViewport } from "@shared/lib/responsive/useIsMobileViewport";
import { AppHeading, AppText } from "@shared/ui/typography";

import closeIcon from "../../../assets/icons/close.svg";
import type {
  EntryExplorationDartThrowResult,
  EntryExplorationDartViewKind,
} from "../application/entryExplorationSeoulTileMapViewInteraction";
import { ENTRY_MESSAGES } from "../config/entryMessages";

import "./EntryExplorationDartGuide.css";

const PANEL_SURFACE = {
  bg: "bg.surfacePaper",
  borderColor: "stroke.brand",
  borderWidth: "strokeWidth.surface",
} as const;

export type EntryExplorationDartGuideProps = {
  isVisible: boolean;
  landedResult: EntryExplorationDartThrowResult | null;
  onClose: () => void;
  onRetryThrow: () => void;
  onStartExploration: (result: EntryExplorationDartThrowResult) => void;
  shotResult: EntryExplorationDartThrowResult | null;
  viewKind?: EntryExplorationDartViewKind;
};

export function EntryExplorationDartGuide({
  isVisible,
  landedResult,
  onClose,
  onRetryThrow,
  onStartExploration,
  shotResult,
  viewKind = "arrow",
}: EntryExplorationDartGuideProps): ReactElement | null {
  const messages = useLocalizedMessages(ENTRY_MESSAGES).dart;
  const isMobileViewport = useIsMobileViewport();
  const isArrowView = viewKind === "arrow";
  const isThrowGuideVisible = isArrowView && !shotResult;

  if (!isVisible) {
    return null;
  }

  return (
    <div className="entry-exploration-dart-guide">
      <AppBox
        className="entry-exploration-dart-guide__action"
        position="absolute"
        right="spacing.4_5"
        top="spacing.4_5"
      >
        <AppIconButton ariaLabel={messages.close} size="sm" onClick={onClose}>
          <img src={closeIcon} alt="" width="20" height="20" />
        </AppIconButton>
      </AppBox>

      {isArrowView && !isMobileViewport && (
        <AppBox
          {...PANEL_SURFACE}
          as="section"
          borderRadius="radius.5"
          className="entry-exploration-dart-guide__intro"
          px={{ base: "spacing.4_5", md: "spacing.6" }}
          pt={{ base: "spacing.4", md: "spacing.7" }}
          pb={{ base: "spacing.3", md: "spacing.7" }}
        >
          <AppStack align="start" gap="xs">
            <AppHeading as="h2" size="detail">
              <AccentedSentence sentence={messages.prompt} />
            </AppHeading>
            <AppText role="detailSupporting" tone="muted">
              <AccentedSentence sentence={messages.hint} />
            </AppText>
          </AppStack>
        </AppBox>
      )}

      {landedResult ? (
        <DartResultPanel
          onRetryThrow={onRetryThrow}
          onStartExploration={onStartExploration}
          result={landedResult}
        />
      ) : null}

      {isThrowGuideVisible && (
        <>
          <AppBox
            {...PANEL_SURFACE}
            as="section"
            borderRadius="radius.5"
            boxShadow="shadow.raised"
            className="entry-exploration-dart-guide__note"
            px="spacing.4_5"
            py="spacing.4"
          >
            <AppStack align="start" gap="xs">
              <AppHeading as="h3" size="sm" tone="brand">
                {messages.gridNumberTitle}
              </AppHeading>
              <AppText role="supporting" tone="muted">
                {messages.gridNumberDescription}
              </AppText>
            </AppStack>
          </AppBox>

          <AppBox
            {...PANEL_SURFACE}
            as="section"
            borderRadius="radius.5"
            boxShadow="shadow.1"
            className="entry-exploration-dart-guide__hint"
            px="spacing.4_5"
            py="spacing.3"
          >
            {isMobileViewport ? (
              <AppHeading align="center" as="h2" size="md">
                <AccentedSentence sentence={messages.prompt} />
              </AppHeading>
            ) : (
              <AppText align="center" role="supporting">
                {messages.arrowHint}
              </AppText>
            )}
          </AppBox>
        </>
      )}
    </div>
  );
}

type DartResultPanelProps = {
  onRetryThrow: () => void;
  onStartExploration: (result: EntryExplorationDartThrowResult) => void;
  result: EntryExplorationDartThrowResult;
};

function DartResultPanel({
  onRetryThrow,
  onStartExploration,
  result,
}: DartResultPanelProps): ReactElement {
  const locale = useLocale();
  const messages = useLocalizedMessages(ENTRY_MESSAGES).dart.result;
  const district = getSeoulDistrictById(result.districtId ?? 0);
  const districtName = district
    ? getSeoulDistrictDisplayName(district, locale)
    : messages.fallbackDistrict;

  return (
    <div className="entry-exploration-dart-guide__result">
      <AppBox
        {...PANEL_SURFACE}
        as="section"
        borderRadius="radius.5"
        boxShadow="shadow.raised"
        px="spacing.4_5"
        py="spacing.4"
      >
        <AppStack align="start" gap="md">
          <AppBadge size="sm" tone="neutral" variant="outline">
            {messages.badge}
          </AppBadge>
          <AppText role="supporting">{messages.flow}</AppText>
          <AppHeading as="h3" size="lg">
            {result.gridNumber} → {districtName}
          </AppHeading>
          <div aria-hidden="true" className="entry-exploration-dart-guide__divider" />
          <AppText role="body">
            {messages.locatedIn(districtName)} <br />
            {messages.startHere}
          </AppText>
        </AppStack>
      </AppBox>

      <AppBox asChild className="entry-exploration-dart-guide__action" width="full">
        <AppButton onClick={() => onStartExploration(result)} size="lg" variant="primary">
          {messages.start(districtName)}
        </AppButton>
      </AppBox>

      <AppBox
        bg="bg.surfacePaper"
        borderColor="stroke.brand"
        borderRadius="radius.4"
        borderWidth="strokeWidth.surface"
        boxShadow="shadow.raised"
        className="entry-exploration-dart-guide__action"
        width="full"
      >
        <AppButton
          className="entry-exploration-dart-guide__retry"
          onClick={onRetryThrow}
          size="lg"
          variant="ghost"
        >
          {messages.retry}
          <span aria-hidden="true" className="entry-exploration-dart-guide__retry-icon" />
        </AppButton>
      </AppBox>
    </div>
  );
}

type AccentedSentenceProps = {
  sentence: { before: string; accent: string; after: string };
};

// 강조 글자가 섞인 문장(앞·강조·뒤)을 그린다. 띄어쓰기는 사전 조각에 들어 있다.
function AccentedSentence({ sentence }: AccentedSentenceProps): ReactElement {
  return (
    <>
      {sentence.before}
      <span className="entry-exploration-dart-guide__accent">{sentence.accent}</span>
      {sentence.after}
    </>
  );
}
