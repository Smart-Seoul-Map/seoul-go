import { useState, type ReactElement } from "react";

import { track } from "@shared/lib/analytics/analytics";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppBox } from "@shared/ui/box";
import { AppButton, AppTextButton } from "@shared/ui/button";
import { AppDialog } from "@shared/ui/dialog";
import { AppVStack } from "@shared/ui/layout";
import { AppHeading, AppText } from "@shared/ui/typography";

import closeIcon from "../../../assets/icons/close.svg";
import compassIcon from "../../../assets/icons/compass.svg";
import documentIcon from "../../../assets/icons/document.svg";
import externalLinkIcon from "../../../assets/icons/external-link.svg";
import heroImage from "../../../assets/entry-exploration/numbers-guide-hero.webp";
import { ENTRY_MESSAGES } from "../config/entryMessages";
import { ENTRY_NATIONAL_POINT_LINK } from "../config/entryNationalPointLink";

import "./EntryCollectedNumbersGuideDialog.css";

const GUIDE_CARD = {
  display: "flex",
  alignItems: "center",
  gap: "spacing.3",
  px: "spacing.4",
  py: "spacing.3",
  bg: "bg.brandWeak",
  borderColor: "stroke.brandWeak",
  borderWidth: 1,
  borderRadius: "radius.4",
} as const;

type EntryCollectedNumbersGuideDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // 있으면 단계 내용 아래에 도움말 패널로 가는 링크를 둔다.
  onHelpOpen?: () => void;
};

// 장소 방문 → 번호 획득 → 번호 줄에 다트 순서로 안내한다. 첫 진입에 자동으로 열리고 내 번호의 "!"로 다시 연다.
export function EntryCollectedNumbersGuideDialog({
  open,
  onOpenChange,
  onHelpOpen,
}: EntryCollectedNumbersGuideDialogProps): ReactElement {
  const messages = useLocalizedMessages(ENTRY_MESSAGES).numberGuide;
  const lastStep = messages.steps.length - 1;
  const [step, setStep] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setStep(0);
  }

  const close = (): void => {
    track({ name: "entry_guide_close", step: step + 1, completed: step === lastStep });
    onOpenChange(false);
  };
  const openHelp = (): void => {
    close();
    onHelpOpen?.();
  };
  const currentStep = messages.steps[step];

  return (
    <AppDialog
      open={open}
      title={
        <AppBox as="span" className="entry-numbers-guide-title">
          {messages.title}
        </AppBox>
      }
      closeOnInteractOutside
      onOpenChange={(nextOpen) => {
        if (!nextOpen) close();
      }}
      closeAction={{
        ariaLabel: messages.close,
        onClick: close,
        children: <img src={closeIcon} alt="" width="28" height="28" />,
      }}
      actions={
        <>
          {step > 0 && (
            <AppButton variant="secondary" size="lg" onClick={() => setStep(step - 1)}>
              {messages.previous}
            </AppButton>
          )}
          {step < lastStep ? (
            <AppButton variant="primary" size="lg" onClick={() => setStep(step + 1)}>
              {messages.next}
            </AppButton>
          ) : (
            <AppButton variant="primary" size="lg" onClick={close}>
              {messages.finish}
            </AppButton>
          )}
        </>
      }
    >
      <AppBox className="entry-numbers-guide">
        <AppVStack gap="sm">
          <AppBox as="header" className="entry-numbers-guide-step">
            <ol className="entry-numbers-guide-progress" aria-label={messages.progressLabel}>
              {messages.steps.map((item, index) => (
                <li
                  key={item.title}
                  aria-current={index === step ? "step" : undefined}
                  data-done={index < step || undefined}
                >
                  {index + 1}
                </li>
              ))}
            </ol>
            <AppHeading as="h3" size="sm">
              {currentStep.title}
            </AppHeading>
            <AppText role="supporting" tone="muted">
              {currentStep.description}
            </AppText>
          </AppBox>
          {step === 1 && <NumberStepContent />}
          {step === lastStep && (
            <AppBox {...GUIDE_CARD} as="section">
              <GuideBadge />
              <AppText role="supporting">{messages.lineTip}</AppText>
            </AppBox>
          )}
          {onHelpOpen && (
            <AppTextButton size="sm" variant="brand" onClick={openHelp}>
              {messages.helpLink}
            </AppTextButton>
          )}
        </AppVStack>
      </AppBox>
    </AppDialog>
  );
}

function GuideBadge(): ReactElement {
  return (
    <AppBox
      as="span"
      aria-hidden="true"
      className="entry-numbers-guide-badge"
      style={{ backgroundImage: `url("${compassIcon}")` }}
    />
  );
}

function NumberStepContent(): ReactElement {
  const messages = useLocalizedMessages(ENTRY_MESSAGES).numberGuide;

  return (
    <>
      <AppBox className="entry-numbers-guide-hero">
        <img src={heroImage} alt={messages.heroAlt} width="676" height="664" />
        <AppBox className="entry-numbers-guide-caption">
          <AppText as="span" role="supporting" align="center">
            {messages.heroCaption}
          </AppText>
        </AppBox>
      </AppBox>
      <AppBox {...GUIDE_CARD} as="section">
        <GuideBadge />
        <AppText>
          <span className="entry-numbers-guide-line">{messages.clueLead}</span>
          <span className="entry-numbers-guide-line">
            {messages.cluePrefix}
            <span className="entry-numbers-guide-accent">{messages.clueAccent}</span>
            {messages.clueSuffix}
          </span>
        </AppText>
      </AppBox>
      <AppBox {...GUIDE_CARD} as="section">
        <AppBox
          as="span"
          aria-hidden="true"
          className="entry-numbers-guide-document"
          style={{ maskImage: `url("${documentIcon}")` }}
        />
        <AppBox className="entry-numbers-guide-national">
          <AppVStack>
            <AppHeading as="h3" size="sm" tone="brand">
              {messages.nationalPointTitle}
            </AppHeading>
            <AppText as="span" role="supporting" tone="muted">
              {messages.nationalPointDescription}
            </AppText>
          </AppVStack>
        </AppBox>
        <a
          className="entry-numbers-guide-link"
          href={ENTRY_NATIONAL_POINT_LINK.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={messages.nationalPointLinkLabel}
        >
          <img src={externalLinkIcon} alt="" width="24" height="24" />
        </a>
      </AppBox>
    </>
  );
}
