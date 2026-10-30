import { useId, useState, type ReactElement } from "react";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { useRomanizedName } from "@shared/lib/i18n/useRomanizedName";
import { AppBox } from "@shared/ui/box";
import { AppHeading, AppText } from "@shared/ui/typography";
import { PLACES_MESSAGES } from "../config/placesMessages";
import {
  PlaceDetailExternalLink,
  type PlaceDetailExternalLinkProps,
} from "./PlaceDetailExternalLink";
import "./place-detail-card.css";

export type PlaceDetailCardProps = {
  title: string;
  description: string;
  address?: string;
  subtitle?: string;
  image?: { src: string; alt: string };
  externalLink?: PlaceDetailExternalLinkProps;
  showHeader?: boolean;
};

function PlaceImage({ image }: Pick<PlaceDetailCardProps, "image">): ReactElement {
  const messages = useLocalizedMessages(PLACES_MESSAGES);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasImage = !!image?.src && failedSrc !== image.src;
  return (
    <div className="PlaceDetailCardImage">
      {hasImage ? (
        <img src={image.src} alt={image.alt} onError={() => setFailedSrc(image.src)} />
      ) : (
        <div className="PlaceDetailImageFallback">
          <img src="/images/seoul-characters/hachi.png" alt="" aria-hidden="true" />
          <AppText as="span" role="detailSupporting" tone="muted">
            {messages.detail.imagePending}
          </AppText>
        </div>
      )}
    </div>
  );
}

export function PlaceDetailCard({
  title,
  description,
  address,
  subtitle,
  image,
  externalLink,
  showHeader = true,
}: PlaceDetailCardProps): ReactElement {
  const titleId = useId();
  const messages = useLocalizedMessages(PLACES_MESSAGES);
  // 값을 주지 않으면 기본 안내 문구, ""이면 숨긴다.
  const visibleSubtitle = subtitle ?? messages.detail.subtitle;
  const romanizedTitle = useRomanizedName(title);
  return (
    <AppBox
      className="PlaceDetailCard"
      role="region"
      aria-labelledby={showHeader ? titleId : undefined}
      aria-label={showHeader ? undefined : title}
      bg="bg.surfacePaper"
      color="text.default"
      borderColor="stroke.weak"
      borderWidth="strokeWidth.surface"
      borderRadius="radius.7"
      width="var(--sg-detail-width)"
      maxWidth="full"
      py="spacing.7"
      px="spacing.5"
    >
      {showHeader && (
        <header className="PlaceDetailCardHeader">
          <AppHeading as="h2" id={titleId} size="detail">
            {title}
          </AppHeading>
          {visibleSubtitle && (
            <AppText role="detailSupporting" tone="muted" align="end">
              {visibleSubtitle}
            </AppText>
          )}
        </header>
      )}
      {romanizedTitle && (
        <div className="PlaceDetailCardRomanizedTitle">
          <AppText role="detailSupporting" tone="muted">
            {romanizedTitle}
          </AppText>
        </div>
      )}
      <PlaceImage image={image} />
      <AppBox
        className="PlaceDetailCardDescription"
        bg="bg.surfacePaper"
        color="text.muted"
        borderColor="stroke.weak"
        borderWidth="strokeWidth.surface"
        borderRadius="radius.4"
        boxShadow="shadow.raised"
        display="flex"
        alignItems="center"
        minHeight="var(--sg-detail-description-min-height)"
        py="spacing.4"
        px="spacing.5"
        mb="spacing.3_5"
      >
        <AppText role="detailBody" tone="muted">
          {description}
        </AppText>
      </AppBox>
      {address && (
        <AppBox
          className="PlaceDetailCardAddress"
          bg="bg.surfacePaper"
          color="text.muted"
          borderColor="stroke.weak"
          borderWidth="strokeWidth.surface"
          borderRadius="radius.4"
          boxShadow="shadow.raised"
          display="flex"
          alignItems="center"
          gap="spacing.5"
          minHeight="var(--sg-detail-address-min-height)"
          py="spacing.5"
          px="spacing.8"
        >
          <span className="PlaceDetailCardLocationIcon" aria-hidden="true" />
          <AppText role="detailSupporting" tone="muted">
            {address}
          </AppText>
        </AppBox>
      )}
      {externalLink && <PlaceDetailExternalLink {...externalLink} />}
    </AppBox>
  );
}
