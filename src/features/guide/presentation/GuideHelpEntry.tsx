import type { ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { GUIDE_HELP_MESSAGES } from "../config/guideHelpMessages";
import { GuideQuestionForm } from "./GuideQuestionForm";

import "./guide-help.css";

type GuideHelpEntryProps = {
  onOpen: () => void;
  onAsk: (question: string) => void;
  onInputFocus?: () => void; // app이 AI 준비 시작(guide.ai.prepare)을 넘긴다
};

// 화면 도움말 입구: 말풍선 아이콘 + 한 줄 입력(모바일은 아이콘만, 입력은 패널 머리글에 있다).
// data-guide-help-trigger: 열린 패널의 내용을 바꾸는 곳이라 패널 밖 누르기로 보지 않는다.
export function GuideHelpEntry({ onOpen, onAsk, onInputFocus }: GuideHelpEntryProps): ReactElement {
  const messages = useLocalizedMessages(GUIDE_HELP_MESSAGES);

  return (
    <div className="GuideHelpEntry" data-guide-help-trigger="">
      <button
        type="button"
        className="GuideHelpEntryIcon"
        aria-label={messages.openButton}
        aria-haspopup="dialog"
        onClick={onOpen}
      >
        <span aria-hidden="true">?</span>
      </button>
      <GuideQuestionForm variant="entry" onAsk={onAsk} onInputFocus={onInputFocus} />
    </div>
  );
}
