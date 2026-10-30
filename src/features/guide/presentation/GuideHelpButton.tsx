import type { ReactElement } from "react";

import "./guide-help.css";

type GuideHelpButtonProps = {
  ariaLabel: string;
  onClick: () => void;
};

// 배지·테마 이름 옆 "?" 버튼. 누르면 그 주제의 답으로 도움말 패널을 연다.
export function GuideHelpButton({ ariaLabel, onClick }: GuideHelpButtonProps): ReactElement {
  return (
    <button
      type="button"
      className="GuideHelpButton"
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      data-guide-help-trigger=""
      onClick={(event) => {
        // 근처 추천 카드 <li onClick=track>처럼 누르기를 받는 부모로 올라가지 않게 한다.
        event.stopPropagation();
        onClick();
      }}
    >
      <span aria-hidden="true">?</span>
    </button>
  );
}
