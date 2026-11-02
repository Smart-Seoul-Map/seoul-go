import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { track } from "@shared/lib/analytics/analytics";

import type { GuideSituation } from "../domain/guideChips";
import { guideAiController, type GuideAiController } from "./guideAiController";
import { logGuideAi } from "./guideAiDebugLog";
import {
  resolveGuideHelpRequest,
  resolveGuideQuestion,
  toGuideHelpEvent,
  type GuideHelpRequest,
  type GuideHelpView,
} from "./guideHelpView";

type GuideHelpState = { isOpen: boolean; view: GuideHelpView };
// 테스트는 새 컨트롤러를 넣는다. 앱은 넘기지 않고 페이지에 하나뿐인 컨트롤러를 쓴다.
type UseGuideHelpOptions = { aiController?: GuideAiController };

const INITIAL_STATE: GuideHelpState = { isOpen: false, view: { kind: "home" } };

// 입력 문장은 view로 바꾼 뒤 버린다. localStorage·URL·전역 store 어디에도 남기지 않는다.
// AI 주제 찾기(REQ-F-010)에는 기기 안 모델에만 넘기고, 답을 기다리는 동안만 들고 있다.
export function useGuideHelp({ aiController = guideAiController }: UseGuideHelpOptions = {}) {
  const [state, setState] = useState<GuideHelpState>(INITIAL_STATE);
  const aiStatus = useSyncExternalStore(aiController.subscribe, aiController.getStatus);
  const pendingQuestionRef = useRef<AbortController | null>(null);
  const situationRef = useRef<GuideSituation | null>(null);

  const cancelPendingQuestion = useCallback(() => {
    pendingQuestionRef.current?.abort();
    pendingQuestionRef.current = null;
  }, []);

  // 이벤트는 setState 갱신 함수 밖(누른 그 시점)에서 한 번만 남긴다(StrictMode 이중 호출 방지).
  const showView = useCallback((view: GuideHelpView) => {
    const event = toGuideHelpEvent(view);
    if (event) track(event);
    setState({ isOpen: true, view });
  }, []);

  const show = useCallback(
    (request: GuideHelpRequest) => {
      cancelPendingQuestion(); // 묻던 질문의 답이 늦게 와도 지금 화면을 덮지 않는다
      aiController.prepare(); // 패널을 열 때 AI 상태 확인(요구 1). 두 번째부터는 아무 일도 안 한다
      if (request.kind !== "question" || !aiController.canFindTopic()) {
        showView(resolveGuideHelpRequest(request));
        return;
      }
      const { question } = request;
      // AI 준비 중이면 검색어 찾기를 먼저 본다. 답이 있으면 준비를 기다리지 않고 바로 보여 준다(AI 안 부름).
      const keywordFirstView = aiController.isPreparing() ? resolveGuideQuestion(question) : null;
      if (keywordFirstView?.kind === "answer") {
        logGuideAi({
          kind: "keyword-first",
          topicId: keywordFirstView.topicId,
          status: aiController.getStatus().kind,
        });
        showView(keywordFirstView);
        return;
      }
      const pending = new AbortController();
      pendingQuestionRef.current = pending;
      setState({ isOpen: true, view: { kind: "finding" } });
      void aiController
        .findTopicId(question, situationRef.current, pending.signal)
        .then((topicId) => {
          if (pending.signal.aborted) return; // 그사이 다른 화면을 열었거나 닫았다
          pendingQuestionRef.current = null;
          // other·실패·시간 초과 → 검색어 찾기 → 없으면 모름 안내(요구 14·15)
          showView(
            topicId
              ? { kind: "answer", topicId, via: "ai", alternativeTopicIds: [] }
              : resolveGuideQuestion(question)
          );
        });
    },
    [aiController, cancelPendingQuestion, showView]
  );

  // 닫을 때 view는 남긴다. 패널이 내려가는 동안 내용이 바뀌지 않게 하기 위해서다.
  // 묻던 질문은 멈춘다. 그래야 나중에 온 답이 패널을 다시 열지 않는다.
  const close = useCallback(() => {
    cancelPendingQuestion();
    setState((current) => ({ ...current, isOpen: false }));
  }, [cancelPendingQuestion]);

  // 패널이 지금 화면·모은 번호 수를 알려 준다. AI에 질문을 보낼 때 같이 넘긴다(요구 12).
  const syncSituation = useCallback((situation: GuideSituation) => {
    situationRef.current = situation;
  }, []);

  useEffect(() => cancelPendingQuestion, [cancelPendingQuestion]);

  return {
    isOpen: state.isOpen,
    view: state.view,
    show,
    close,
    syncSituation,
    ai: {
      status: aiStatus,
      prepare: aiController.prepare, // 입구 입력칸 포커스에서 준비를 미리 시작한다
      accept: aiController.accept,
      decline: aiController.decline,
      turnOn: aiController.turnOn,
    },
  };
}

export type GuideHelpController = ReturnType<typeof useGuideHelp>;
