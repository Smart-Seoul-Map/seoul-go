import { useMemo } from "react";

import { useLocale } from "./localeStore";
import { romanizeKoreanName } from "./romanizeKoreanName";

// 영어 화면에서만 한국어 이름 아래 보여 줄 로마자를 돌려준다. 한국어 화면이면 null.
export function useRomanizedName(name: string): string | null {
  const locale = useLocale();

  return useMemo(() => (locale === "en" ? romanizeKoreanName(name) : null), [locale, name]);
}
