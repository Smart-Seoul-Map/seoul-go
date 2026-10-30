import type { GuideHelpMessages } from "./guideHelpMessages.ko";

// 검수 전 초안. 키·함수 인자는 ko와 같아야 한다(satisfies가 확인).
export const GUIDE_HELP_MESSAGES_EN = {
  panelTitle: "Help",
  panelBodyLabel: "Help content",
  openButton: "Open help",
  inputLabel: "Ask Haechi",
  inputPlaceholder: "Ask Haechi anything",
  submit: "Send",
  chipsTitle: "You can ask me things like these",
  alternativesTitle: "Did you mean this?",
  unknown: "I'm not sure about that. Pick one below",
  showAll: "See all",
  showHome: "Back to start",
  categories: { usage: "How to use", concept: "Concepts", theme: "Themes" },
  ai: {
    offerTitle: "Search smarter with AI",
    offerBody:
      "The AI built into Chrome picks the right help even if you word your question differently. What you ask never leaves this device.",
    offerNote:
      "The AI model downloads once, the first time. Chrome decides its size, and you need at least 22 GB of free storage. It downloads only on a connection without data charges, such as Wi-Fi.",
    accept: "Search smarter with AI",
    decline: "Not now",
    downloading: "Preparing AI",
    turnOn: "Turn on AI search",
    finding: "Haechi is looking for it",
    foundByAi: "Found by AI",
  },
} as const satisfies GuideHelpMessages;
