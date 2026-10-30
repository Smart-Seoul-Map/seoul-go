export const GUIDE_AI_CONSENT_STORAGE_KEY = "seoul-go:guide-ai-consent:v1";
export type GuideAiConsent = "granted" | "declined" | "unset";
type GuideAiConsentStorage = Pick<Storage, "getItem" | "setItem">;

// 동의·거절만 남긴다. 입력 문장은 어디에도 저장하지 않는다.
export function readGuideAiConsent(
  storage: GuideAiConsentStorage | null = getBrowserStorage()
): GuideAiConsent {
  try {
    const value = storage?.getItem(GUIDE_AI_CONSENT_STORAGE_KEY);

    return value === "granted" || value === "declined" ? value : "unset";
  } catch {
    return "unset";
  }
}

export function writeGuideAiConsent(
  consent: Exclude<GuideAiConsent, "unset">,
  storage: GuideAiConsentStorage | null = getBrowserStorage()
): void {
  try {
    storage?.setItem(GUIDE_AI_CONSENT_STORAGE_KEY, consent);
  } catch {
    // 저장하지 못하면 다음 방문에 다시 물을 뿐이다.
  }
}

function getBrowserStorage(): GuideAiConsentStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
