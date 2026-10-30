import { useState, type ReactElement, type SubmitEvent } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppButton } from "@shared/ui/button";

import { GUIDE_HELP_MESSAGES } from "../config/guideHelpMessages";
import { GUIDE_QUESTION_MAX_LENGTH } from "../domain/guideKeywordSearch";

import "./guide-help.css";

type GuideQuestionFormProps = {
  variant: "entry" | "panel";
  onAsk: (question: string) => void;
  onInputFocus?: () => void;
};

// 입력 문장은 보낼 때까지만 이 컴포넌트 상태에 두고, 보내면 비운다.
// ph-no-capture: PostHog 자동 수집이 이 form을 건드리지 않게 한다(원문 비수집).
export function GuideQuestionForm({
  variant,
  onAsk,
  onInputFocus,
}: GuideQuestionFormProps): ReactElement {
  const messages = useLocalizedMessages(GUIDE_HELP_MESSAGES);
  const [question, setQuestion] = useState("");
  const canSubmit = question.trim().length > 0;

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!canSubmit) return;
    onAsk(question);
    setQuestion("");
  };

  return (
    <form
      className="GuideQuestionForm ph-no-capture"
      data-variant={variant}
      onSubmit={handleSubmit}
    >
      <input
        className="GuideQuestionInput"
        type="text"
        value={question}
        maxLength={GUIDE_QUESTION_MAX_LENGTH}
        enterKeyHint="send"
        autoComplete="off"
        aria-label={messages.inputLabel}
        placeholder={messages.inputPlaceholder}
        onChange={(event) => setQuestion(event.target.value)}
        onFocus={onInputFocus}
      />
      <AppButton type="submit" size="sm" variant="primary" disabled={!canSubmit}>
        {messages.submit}
      </AppButton>
    </form>
  );
}
