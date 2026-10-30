import { ENTRY_ASSET_PLACES } from "@features/entry-exploration";
import { createGuideMessagesKo } from "@features/guide";

// 테마·에셋 설명은 인트로 설정 문구를 그대로 쓴다(REQ-F-008 요구 8, 두 벌 금지).
export const GUIDE_MESSAGES_KO = createGuideMessagesKo({
  "theme.1777251935025.answer": ENTRY_ASSET_PLACES.waterfront.description,
  "asset.hanok.answer": ENTRY_ASSET_PLACES.hanok.description,
  "asset.store.answer": ENTRY_ASSET_PLACES.store.description,
});
