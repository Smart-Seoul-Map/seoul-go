import { romanize } from "es-hangul";

const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;
const WORD_START = /(^|[\s(·-])([a-z])/g;

export function hasHangul(text: string): boolean {
  return HANGUL.test(text);
}

// 장소 이름(API 데이터)은 바꾸지 않고, 영어 화면에서 함께 보여 줄 로마자(국어의 로마자 표기법)만 만든다.
// 한글이 없으면 null.
export function romanizeKoreanName(name: string): string | null {
  if (!hasHangul(name)) return null;

  return romanize(name.normalize("NFC")).replace(
    WORD_START,
    (_match, lead: string, letter: string) => lead + letter.toUpperCase()
  );
}
