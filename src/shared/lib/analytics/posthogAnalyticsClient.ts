import posthog from "posthog-js";

import type { AnalyticsClient } from "./analyticsEvents";

type PosthogAnalyticsClientOptions = {
  apiKey: string;
  apiHost: string;
  appCommit: string;
  appBranch: string;
  appLocale?: string;
};

export function createPosthogAnalyticsClient({
  apiKey,
  apiHost,
  appCommit,
  appBranch,
  appLocale,
}: PosthogAnalyticsClientOptions): AnalyticsClient {
  posthog.init(apiKey, {
    api_host: apiHost,
    defaults: "2026-05-30",
    person_profiles: "identified_only",
    capture_exceptions: true,
    disable_session_recording: true,
  });
  posthog.register({
    app_commit: appCommit,
    app_branch: appBranch,
    ...(appLocale ? { app_locale: appLocale } : {}),
  });

  return {
    capture: ({ name, ...properties }) => {
      posthog.capture(name, properties);
    },
    captureError: (error) => {
      posthog.captureException(error);
    },
    setLocale: (locale) => {
      posthog.register({ app_locale: locale });
    },
  };
}
