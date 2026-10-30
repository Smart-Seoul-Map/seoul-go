import { useCallback, useRef, useState } from "react";
import type { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";

import { createCharacterSpeechAnchor } from "@shared/lib/character/characterSpeechAnchor";
import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";

import { ENTRY_MESSAGES } from "../config/entryMessages";
import type { EntryMessages } from "../config/entryMessages.ko";

type UseEntryCharacterSpeechOptions = {
  hasStarted: boolean;
  isDartActive: boolean;
  isPaused: boolean;
};

export type EntryCharacterSpeechLine =
  { key: "intro" } | { key: "firstNumber"; numbers: readonly number[] };

type EntryCharacterSpeech = {
  anchor: CSS2DObject;
  message: string | null;
  handleCharacterMovingChange: (isMoving: boolean) => void;
  say: (line: EntryCharacterSpeechLine) => void;
};

type SpeechStatus = "pending" | "visible" | "ended";

export function useEntryCharacterSpeech({
  hasStarted,
  isDartActive,
  isPaused,
}: UseEntryCharacterSpeechOptions): EntryCharacterSpeech {
  const messages = useLocalizedMessages(ENTRY_MESSAGES).speech;
  const [anchor] = useState(createCharacterSpeechAnchor);
  const [line, setLine] = useState<EntryCharacterSpeechLine>({ key: "intro" });
  const [status, setStatus] = useState<SpeechStatus>("pending");
  const hasStartedRef = useRef(hasStarted);
  hasStartedRef.current = hasStarted;
  const isMovingRef = useRef(false);

  // A line waits while the character walks, shows on the next stop, and ends on the walk after that.
  const handleCharacterMovingChange = useCallback((isMoving: boolean) => {
    isMovingRef.current = isMoving;
    if (!hasStartedRef.current) return;
    setStatus((current) => {
      if (isMoving) return current === "visible" ? "ended" : current;
      return current === "pending" ? "visible" : current;
    });
  }, []);

  const say = useCallback((nextLine: EntryCharacterSpeechLine) => {
    setLine(nextLine);
    setStatus(isMovingRef.current ? "pending" : "visible");
  }, []);

  if (status !== "ended" && hasStarted && isDartActive) {
    setStatus("ended");
  }

  // Pausing only hides the bubble; the line keeps its status and shows again once resumed.
  const message = status === "visible" && !isPaused ? toSpeechMessage(line, messages) : null;

  return { anchor, message, handleCharacterMovingChange, say };
}

// 대사는 줄 key만 상태로 두고 문구는 그릴 때 만든다. 언어를 바꾸면 떠 있는 대사도 바로 바뀐다.
function toSpeechMessage(
  line: EntryCharacterSpeechLine,
  messages: EntryMessages["speech"]
): string {
  return line.key === "intro" ? messages.intro : messages.firstNumber(line.numbers);
}
