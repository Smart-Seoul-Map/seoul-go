import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from "react";

import {
  AppResponsivePanel,
  FLOATING_PANEL_SHEET_OPTIONS,
  FLOATING_PANEL_SIDE_OPTIONS,
  type PanelSnapPoint,
} from "@shared/ui/responsive-panel";

import type { GuideHelpController } from "../application/useGuideHelp";
import { GUIDE_CHIP_RULES } from "../config/guideHelpConfig";
import { GUIDE_HELP_MESSAGES } from "../config/guideHelpMessages";
import type { GuideMessages } from "../config/guideMessages.ko";
import type { GuideTopicId } from "../config/guideTopics";
import { selectGuideChipTopicIds, type GuideSituation } from "../domain/guideChips";
import { GuideHelpContent } from "./GuideHelpContent";
import { GuideQuestionForm } from "./GuideQuestionForm";

import "./guide-help.css";

const SHEET_INITIAL_SNAP_POINT = FLOATING_PANEL_SHEET_OPTIONS.snapPoints[0];
const SHEET_EXPANDED_SNAP_POINT = FLOATING_PANEL_SHEET_OPTIONS.snapPoints[1];
// 패널 안, 그리고 열린 패널의 내용을 바꾸는 입구·"?"는 패널 밖 누르기로 보지 않는다.
const GUIDE_HELP_INSIDE_SELECTOR = ".GuideHelpPanel, [data-guide-help-trigger]";

type GuideHelpPanelProps = {
  help: GuideHelpController;
  // app이 사전을 넘긴다(외부 문구를 채운 사전은 app에서 만든다).
  messages: GuideMessages;
  situation: GuideSituation;
};

// 지도·장면을 덮지 않는 떠 있는 패널(modal=false). 닫기 버튼·Esc·패널 밖 누르기로 닫는다.
export function GuideHelpPanel({ help, messages, situation }: GuideHelpPanelProps): ReactElement {
  const [snapPoint, setSnapPoint] = useState<PanelSnapPoint | null>(SHEET_INITIAL_SNAP_POINT);
  const [wasOpen, setWasOpen] = useState(help.isOpen);
  if (help.isOpen !== wasOpen) {
    setWasOpen(help.isOpen);
    if (help.isOpen) setSnapPoint(SHEET_INITIAL_SNAP_POINT);
  }
  useCloseOnOutsidePointerDown(help.isOpen, help.close);
  const contentRef = useRef<HTMLDivElement | null>(null);
  // 화면이 바뀌면 본문 스크롤을 맨 위로 돌린다. 본문을 새로 그리지 않아 aria-live 영역이 이어진다.
  useLayoutEffect(() => {
    const body = contentRef.current?.parentElement;
    if (body) body.scrollTop = 0;
  }, [help.view]);
  const chipTopicIds = selectGuideChipTopicIds<GuideTopicId>(situation, GUIDE_CHIP_RULES);

  return (
    <AppResponsivePanel.Root
      open={help.isOpen}
      modal={false}
      onOpenChange={(next) => {
        if (!next) help.close();
      }}
      sidePanelRootProps={FLOATING_PANEL_SIDE_OPTIONS}
      bottomSheetRootProps={{
        ...FLOATING_PANEL_SHEET_OPTIONS,
        activeSnapPoint: snapPoint,
        setActiveSnapPoint: setSnapPoint,
      }}
    >
      <AppResponsivePanel.Content
        className="GuideHelpPanel"
        title={GUIDE_HELP_MESSAGES.panelTitle}
        width="var(--sg-detail-width)"
        showHandle
        // 머리글은 스크롤되지 않아 입력 칸이 늘 보인다. 모바일은 입력하면 시트를 올려 키보드에 가리지 않게 한다.
        headerTrailing={
          <GuideQuestionForm
            variant="panel"
            onAsk={(question) => help.show({ kind: "question", question })}
            onInputFocus={() => setSnapPoint(SHEET_EXPANDED_SNAP_POINT)}
          />
        }
      >
        {/* REQ-F-010: 이 자리(입력 칸 아래·내용 위)에 AI 상태 줄(동의·진행률·'AI 찾기 켜기')을 넣는다. */}
        <AppResponsivePanel.Body
          className="GuideHelpBody"
          aria-label={GUIDE_HELP_MESSAGES.panelBodyLabel}
        >
          <div ref={contentRef} aria-live="polite">
            <GuideHelpContent
              view={help.view}
              chipTopicIds={chipTopicIds}
              messages={messages}
              onRequest={help.show}
            />
          </div>
        </AppResponsivePanel.Body>
      </AppResponsivePanel.Content>
    </AppResponsivePanel.Root>
  );
}

function useCloseOnOutsidePointerDown(isOpen: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!isOpen) return;
    const handleDocumentPointerDown = (event: PointerEvent): void => {
      if (event.target instanceof Element && event.target.closest(GUIDE_HELP_INSIDE_SELECTOR)) {
        return;
      }
      onClose();
    };
    document.addEventListener("pointerdown", handleDocumentPointerDown, true);

    return () => document.removeEventListener("pointerdown", handleDocumentPointerDown, true);
  }, [isOpen, onClose]);
}
