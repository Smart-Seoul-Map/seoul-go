import type { ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppBox } from "@shared/ui/box";
import { AppTextButton } from "@shared/ui/button";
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
  // 있으면 내용 아래에 도움말 패널로 가는 링크를 둔다.
  onHelpOpen?: () => void;
};

export function EntryCollectedNumbersGuideDialog({
  open,
  onOpenChange,
  onHelpOpen,
}: EntryCollectedNumbersGuideDialogProps): ReactElement {
  const messages = useLocalizedMessages(ENTRY_MESSAGES).numberGuide;
  const openHelp = (): void => {
    onOpenChange(false);
    onHelpOpen?.();
  };

  return (
    <AppDialog
      open={open}
      title={
        <AppBox as="span" className="entry-numbers-guide-title">
          {messages.title}
        </AppBox>
      }
      closeOnInteractOutside
      onOpenChange={onOpenChange}
      closeAction={{
        ariaLabel: messages.close,
        onClick: () => onOpenChange(false),
        children: <img src={closeIcon} alt="" width="28" height="28" />,
      }}
    >
      <AppBox className="entry-numbers-guide">
        <AppVStack gap="sm">
          <AppBox className="entry-numbers-guide-hero">
            <img src={heroImage} alt={messages.heroAlt} width="676" height="664" />
            <AppBox className="entry-numbers-guide-caption">
              <AppText as="span" role="supporting" align="center">
                {messages.heroCaption}
              </AppText>
            </AppBox>
          </AppBox>
          <AppBox {...GUIDE_CARD} as="section">
            <AppBox
              as="span"
              aria-hidden="true"
              className="entry-numbers-guide-badge"
              style={{ backgroundImage: `url("${compassIcon}")` }}
            />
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
