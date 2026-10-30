import { useCallback, useState } from "react";

import { track } from "@shared/lib/analytics/analytics";

import {
  resolveGuideHelpRequest,
  toGuideHelpEvent,
  type GuideHelpRequest,
  type GuideHelpView,
} from "./guideHelpView";

type GuideHelpState = { isOpen: boolean; view: GuideHelpView };

const INITIAL_STATE: GuideHelpState = { isOpen: false, view: { kind: "home" } };

// 입력 문장은 view로 바꾼 뒤 버린다. localStorage·URL·전역 store 어디에도 남기지 않는다.
export function useGuideHelp() {
  const [state, setState] = useState<GuideHelpState>(INITIAL_STATE);
  // 이벤트는 setState 갱신 함수 밖(누른 그 시점)에서 한 번만 남긴다(StrictMode 이중 호출 방지).
  const show = useCallback((request: GuideHelpRequest) => {
    const view = resolveGuideHelpRequest(request);
    const event = toGuideHelpEvent(view);
    if (event) track(event);
    setState({ isOpen: true, view });
  }, []);
  // 닫을 때 view는 남긴다. 패널이 내려가는 동안 내용이 바뀌지 않게 하기 위해서다.
  const close = useCallback(() => setState((current) => ({ ...current, isOpen: false })), []);

  return { isOpen: state.isOpen, view: state.view, show, close };
}

export type GuideHelpController = ReturnType<typeof useGuideHelp>;
