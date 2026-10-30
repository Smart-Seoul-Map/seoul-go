import type { ReactElement } from "react";

import { LOCALE_LABELS, SUPPORTED_LOCALES } from "@shared/lib/i18n/locale";
import { changeLocale, useLocale } from "@shared/lib/i18n/localeStore";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { SHARED_UI_MESSAGES } from "../messages/sharedUiMessages";
import "./locale-switch.css";

// 한 | EN 두 칸 전환 버튼. 언어만 바꾸고 화면 이동·새로고침은 하지 않는다.
export function AppLocaleSwitch(): ReactElement {
  const locale = useLocale();
  const messages = useLocalizedMessages(SHARED_UI_MESSAGES);

  return (
    <div className="AppLocaleSwitch" role="group" aria-label={messages.localeSwitch.label}>
      {SUPPORTED_LOCALES.map((option) => (
        <button
          key={option}
          type="button"
          className="AppLocaleSwitchOption"
          lang={option}
          // 보이는 "한"·"EN"이 접근 이름 안에 들어 있다(label-in-name).
          aria-label={LOCALE_LABELS[option].name}
          aria-pressed={option === locale}
          onClick={() => {
            if (option !== locale) changeLocale(option);
          }}
        >
          {LOCALE_LABELS[option].short}
        </button>
      ))}
    </div>
  );
}
