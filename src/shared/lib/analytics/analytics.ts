import type { AnalyticsClient, AnalyticsEvent } from "./analyticsEvents";

const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";
const LOCAL_BUILD_LABEL = "local";

let client: AnalyticsClient | null = null;
let appLocale: string | undefined;

export function initAnalytics(): void {
  const apiKey = import.meta.env.VITE_POSTHOG_KEY;
  const branch = import.meta.env.CF_PAGES_BRANCH;
  const isAnalyticsBranch = branch === "dev" || branch === "main";

  if (!apiKey || !isAnalyticsBranch) {
    return;
  }

  void import("./posthogAnalyticsClient").then(({ createPosthogAnalyticsClient }) => {
    client = createPosthogAnalyticsClient({
      apiKey,
      apiHost: import.meta.env.VITE_POSTHOG_HOST || DEFAULT_POSTHOG_HOST,
      appCommit: import.meta.env.CF_PAGES_COMMIT_SHA || LOCAL_BUILD_LABEL,
      appBranch: branch,
      appLocale,
    });
  });
}

// 현재 화면 언어를 모든 이벤트의 공통 속성(app_locale)으로 둔다. 클라이언트가 늦게 만들어져도 그때의 값을 쓴다.
export function setAnalyticsLocale(locale: string): void {
  appLocale = locale;
  client?.setLocale(locale);
}

export function track(event: AnalyticsEvent): void {
  client?.capture(event);
}

export function captureError(error: unknown): void {
  client?.captureError(error);
}
