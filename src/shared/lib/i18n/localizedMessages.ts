import type { Locale } from "./locale";
import { useLocale } from "./localeStore";

// ko 사전(as const)에서 다른 언어가 따를 모양을 만든다. 문자열 리터럴은 string, 함수는 같은 인자에 string 반환.
// 튜플은 길이까지 같아야 한다.
export type MessagesOf<T> = T extends string
  ? string
  : T extends (...args: infer Args) => string
    ? (...args: Args) => string
    : { readonly [Key in keyof T]: MessagesOf<T[Key]> };

export type LocalizedMessages<T> = Readonly<Record<Locale, T>>;

// 문구는 렌더할 때 꺼낸다. 언어가 바뀌면 다시 그려질 뿐 상태는 그대로다.
export function useLocalizedMessages<T>(messages: LocalizedMessages<T>): T {
  return messages[useLocale()];
}
