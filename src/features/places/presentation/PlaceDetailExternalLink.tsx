import type { ReactElement } from "react";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { PLACES_MESSAGES } from "../config/placesMessages";

export type PlaceDetailExternalLinkProps = {
  href: string;
  label: string;
};

export function PlaceDetailExternalLink({
  href,
  label,
}: PlaceDetailExternalLinkProps): ReactElement {
  const messages = useLocalizedMessages(PLACES_MESSAGES);
  return (
    <a
      className="PlaceDetailExternalLink"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={messages.detail.newTab(label)}
      title={messages.detail.newTabTitle}
    >
      {label}
    </a>
  );
}
