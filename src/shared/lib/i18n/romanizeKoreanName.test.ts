import { describe, expect, test } from "vitest";

import { hasHangul, romanizeKoreanName } from "./romanizeKoreanName";

describe("romanizeKoreanName", () => {
  // es-hangul romanize 공식 예(국어의 로마자 표기법)에 낱말 첫 글자만 대문자로 바꾼 결과다.
  test.each([
    ["종로", "Jongno"],
    ["신라", "Silla"],
    ["왕십리", "Wangsimni"],
    ["압구정 종로", "Apgujeong Jongno"],
    ["한국은korea", "Hangugeunkorea"],
  ])("'%s' → '%s'", (name, romanized) => {
    expect(romanizeKoreanName(name)).toBe(romanized);
  });

  test("괄호·가운뎃점·붙임표 뒤 낱말도 첫 글자를 대문자로 쓴다", () => {
    expect(romanizeKoreanName("남산(서울)")).toBe("Namsan(Seoul)");
    expect(romanizeKoreanName("종로·신라")).toBe("Jongno·Silla");
    expect(romanizeKoreanName("종로-신라")).toBe("Jongno-Silla");
  });

  test("한글이 없는 이름은 로마자 줄을 만들지 않는다", () => {
    expect(romanizeKoreanName("DDP")).toBeNull();
    expect(romanizeKoreanName("")).toBeNull();
  });

  test("한글이 섞였는지 판단한다", () => {
    expect(hasHangul("N서울타워")).toBe(true);
    expect(hasHangul("N Seoul Tower")).toBe(false);
  });
});
