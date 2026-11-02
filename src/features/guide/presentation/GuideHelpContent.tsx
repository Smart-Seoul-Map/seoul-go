import type { ReactElement } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { AppBadge } from "@shared/ui/badge";
import { AppTextButton } from "@shared/ui/button";
import { AppHeading, AppText } from "@shared/ui/typography";

import type { GuideHelpRequest, GuideHelpView } from "../application/guideHelpView";
import type { GuideMessages } from "../config/guideMessages.ko";
import { GUIDE_HELP_MESSAGES } from "../config/guideHelpMessages";
import { GUIDE_TOPICS, getGuideTopic, type GuideTopicId } from "../config/guideTopics";
import { GUIDE_TOPIC_CATEGORIES } from "../domain/guideTopic";

import "./guide-help.css";

// 전체 보기: 사용법·개념·테마 순서로 주제 파일의 모든 주제를 나눈다.
const GUIDE_TOPIC_GROUPS = GUIDE_TOPIC_CATEGORIES.map((category) => ({
  category,
  topicIds: GUIDE_TOPICS.filter((topic) => topic.category === category).map((topic) => topic.id),
}));

type GuideHelpContentProps = {
  view: GuideHelpView;
  chipTopicIds: readonly GuideTopicId[];
  messages: GuideMessages;
  onRequest: (request: GuideHelpRequest) => void;
};

// 화면에는 주제 사전의 질문·답과 GUIDE_HELP_MESSAGES 고정 문구만 보인다. 사용자가 친 문장은 다시 보여 주지 않는다.
export function GuideHelpContent({
  view,
  chipTopicIds,
  messages,
  onRequest,
}: GuideHelpContentProps): ReactElement {
  const helpMessages = useLocalizedMessages(GUIDE_HELP_MESSAGES);
  const selectTopic = (topicId: GuideTopicId): void =>
    onRequest({ kind: "topic", topicId, via: "chip" });
  const showAll = (): void => onRequest({ kind: "all" });
  const showHome = (): void => onRequest({ kind: "home" });

  switch (view.kind) {
    case "home":
      return (
        <div className="GuideHelpView">
          <AppText role="supporting" tone="muted">
            {helpMessages.chipsTitle}
          </AppText>
          <GuideTopicChips topicIds={chipTopicIds} messages={messages} onSelect={selectTopic} />
          <GuideHelpActions onShowAll={showAll} />
        </div>
      );
    case "answer":
      return (
        <div className="GuideHelpView">
          <GuideTopicAnswer
            topicId={view.topicId}
            isFoundByAi={view.via === "ai"}
            messages={messages}
          />
          {view.alternativeTopicIds.length > 0 && (
            <>
              <AppText role="supporting" tone="muted">
                {helpMessages.alternativesTitle}
              </AppText>
              <GuideTopicChips
                topicIds={view.alternativeTopicIds}
                messages={messages}
                onSelect={selectTopic}
              />
            </>
          )}
          <GuideHelpActions onShowHome={showHome} onShowAll={showAll} />
        </div>
      );
    case "finding":
      // REQ-F-010: AI가 고르는 중(AI 답 최대 5초, 준비 중이면 앞에 세션 대기 최대 15초). aria-live 영역 안이라 낭독된다.
      return (
        <div className="GuideHelpView">
          <AppText>{helpMessages.ai.finding}</AppText>
        </div>
      );
    case "unknown":
      return (
        <div className="GuideHelpView">
          <AppText>{helpMessages.unknown}</AppText>
          <GuideTopicChips topicIds={chipTopicIds} messages={messages} onSelect={selectTopic} />
          <GuideHelpActions onShowAll={showAll} />
        </div>
      );
    case "all":
      return (
        <div className="GuideHelpView">
          <GuideHelpActions onShowHome={showHome} />
          {GUIDE_TOPIC_GROUPS.map((group) => (
            <section key={group.category} className="GuideHelpGroup">
              <AppHeading as="h3" size="sm">
                {helpMessages.categories[group.category]}
              </AppHeading>
              <GuideTopicChips
                topicIds={group.topicIds}
                messages={messages}
                onSelect={selectTopic}
              />
            </section>
          ))}
        </div>
      );
  }
}

type GuideTopicAnswerProps = {
  topicId: GuideTopicId;
  isFoundByAi: boolean;
  messages: GuideMessages;
};

function GuideTopicAnswer({ topicId, isFoundByAi, messages }: GuideTopicAnswerProps): ReactElement {
  const helpMessages = useLocalizedMessages(GUIDE_HELP_MESSAGES);
  const topic = getGuideTopic(topicId);

  return (
    <article className="GuideHelpAnswer">
      {/* REQ-F-010 요구 17: AI가 고른 답에는 카드 머리에 'AI로 찾음'을 단다. */}
      {isFoundByAi && (
        <div className="GuideHelpAnswerMeta">
          <AppBadge size="xs" tone="info" variant="weak">
            {helpMessages.ai.foundByAi}
          </AppBadge>
        </div>
      )}
      <AppHeading as="h3" size="sm">
        {messages[topic.question]}
      </AppHeading>
      <AppText>{messages[topic.answer]}</AppText>
    </article>
  );
}

type GuideTopicChipsProps = {
  topicIds: readonly GuideTopicId[];
  messages: GuideMessages;
  onSelect: (topicId: GuideTopicId) => void;
};

// 칩은 AppButton 대신 줄바꿈되는 버튼으로 만든다. 긴 질문이 한 줄 고정 높이에서 잘리지 않게 하기 위해서다.
function GuideTopicChips({ topicIds, messages, onSelect }: GuideTopicChipsProps): ReactElement {
  return (
    <ul className="GuideHelpChips">
      {topicIds.map((topicId) => (
        <li key={topicId}>
          <button type="button" className="GuideHelpChip" onClick={() => onSelect(topicId)}>
            {messages[getGuideTopic(topicId).question]}
          </button>
        </li>
      ))}
    </ul>
  );
}

type GuideHelpActionsProps = {
  onShowHome?: () => void;
  onShowAll?: () => void;
};

function GuideHelpActions({ onShowHome, onShowAll }: GuideHelpActionsProps): ReactElement {
  const helpMessages = useLocalizedMessages(GUIDE_HELP_MESSAGES);

  return (
    <div className="GuideHelpActions">
      {onShowHome && (
        <AppTextButton size="sm" variant="brand" onClick={onShowHome}>
          {helpMessages.showHome}
        </AppTextButton>
      )}
      {onShowAll && (
        <AppTextButton size="sm" variant="brand" onClick={onShowAll}>
          {helpMessages.showAll}
        </AppTextButton>
      )}
    </div>
  );
}
