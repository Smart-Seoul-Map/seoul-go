import type { ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppButton, AppTextButton } from "@shared/ui/button";
import { AppCaption, AppText } from "@shared/ui/typography";

import type { GuideAiStatus } from "../application/guideAiController";
import { GUIDE_HELP_MESSAGES } from "../config/guideHelpMessages";

import "./guide-help.css";

type GuideAiStatusBarProps = {
  status: GuideAiStatus;
  onAccept: () => void;
  onDecline: () => void;
  onTurnOn: () => void;
};

// 패널 입력 칸 아래 AI 상태 줄(REQ-F-010). off·checking·preparing·ready에서는 아무것도 그리지 않는다(요구 6).
export function GuideAiStatusBar({
  status,
  onAccept,
  onDecline,
  onTurnOn,
}: GuideAiStatusBarProps): ReactElement | null {
  const messages = useLocalizedMessages(GUIDE_HELP_MESSAGES).ai;

  switch (status.kind) {
    case "offer":
      return (
        <section className="GuideAiStatusBar" aria-label={messages.offerTitle}>
          <AppText>{messages.offerBody}</AppText>
          <AppCaption>{messages.offerNote}</AppCaption>
          <div className="GuideAiStatusBarActions">
            {/* 이 클릭 처리 안에서 바로 create()가 불린다(요구 4) */}
            <AppButton size="sm" variant="primary" onClick={onAccept}>
              {messages.accept}
            </AppButton>
            <AppTextButton size="sm" onClick={onDecline}>
              {messages.decline}
            </AppTextButton>
          </div>
        </section>
      );
    case "downloading":
      return (
        <div className="GuideAiStatusBar">
          <AppCaption>{formatDownloadLabel(messages.downloading, status.progress)}</AppCaption>
          {/* value가 없으면 진행 정도를 모르는 막대로 그린다 */}
          <progress
            className="GuideAiProgress"
            max={1}
            value={status.progress ?? undefined}
            aria-label={messages.downloading}
          />
        </div>
      );
    case "declined":
      return (
        <div className="GuideAiStatusBar">
          <AppTextButton size="sm" variant="brand" onClick={onTurnOn}>
            {messages.turnOn}
          </AppTextButton>
        </div>
      );
    case "off":
    case "checking":
    case "preparing":
    case "ready":
      return null;
  }
}

function formatDownloadLabel(label: string, progress: number | null): string {
  return progress === null ? label : `${label} ${Math.round(progress * 100)}%`;
}
