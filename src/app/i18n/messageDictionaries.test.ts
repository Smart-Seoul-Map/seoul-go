import { describe, expect, test } from "vitest";

// 모든 feature의 사전을 짝지어 비교하는 테스트 전용 메타 검사다. import 문이 아니라 glob으로 읽는다.
const KO_MODULES = import.meta.glob<Record<string, unknown>>("/src/**/*Messages.ko.ts", {
  eager: true,
});
const EN_MODULES = import.meta.glob<Record<string, unknown>>("/src/**/*Messages.en.ts", {
  eager: true,
});

const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;
// ko 사전 묶음(_KO)과 사전을 만드는 함수(…Ko)는 en에 같은 이름(_EN, …En)이 있어야 한다.
const KO_EXPORT_SUFFIX = /(_KO|Ko)$/;
// 함수 문구는 인자 모양을 모르므로 여러 예시 인자로 불러 본다. 던지는 조합은 건너뛴다.
const SAMPLE_ARGUMENTS: readonly unknown[] = ["Name", 0, 1, 2, true, false, null, [1, 2]];

type MessageLeaf = { path: string; value: unknown };

function toEnPath(koPath: string): string {
  return koPath.replace(/\.ko\.ts$/, ".en.ts");
}

function toEnExportName(koName: string): string {
  return koName.replace(/_KO$/, "_EN").replace(/Ko$/, "En");
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// 사전을 끝 값(문자열·함수)까지 펼친다. 배열은 칸 번호가 경로에 들어가 길이까지 비교된다.
function collectLeaves(value: unknown, path = ""): MessageLeaf[] {
  if (Array.isArray(value) || isPlainObject(value)) {
    return Object.entries(value).flatMap(([key, child]) =>
      collectLeaves(child, path ? `${path}.${key}` : key)
    );
  }

  return [{ path, value }];
}

function callWithSamples(message: (...args: unknown[]) => unknown): string[] {
  const results: string[] = [];
  for (const sample of SAMPLE_ARGUMENTS) {
    try {
      const result = message(...Array.from({ length: message.length }, () => sample));
      if (typeof result === "string") results.push(result);
    } catch {
      // 이 예시 인자로는 부를 수 없는 함수다(예: 배열을 받는 함수에 문자열).
    }
  }

  return results;
}

function getDictionaryPairs(): [string, Record<string, unknown>, Record<string, unknown>][] {
  return Object.entries(KO_MODULES).flatMap(([koPath, koModule]) => {
    const enModule = EN_MODULES[toEnPath(koPath)];

    return Object.keys(koModule)
      .filter((name) => /_KO$/.test(name) && isPlainObject(koModule[name]))
      .map((name): [string, Record<string, unknown>, Record<string, unknown>] => [
        `${koPath}#${name}`,
        koModule[name] as Record<string, unknown>,
        enModule?.[toEnExportName(name)] as Record<string, unknown>,
      ]);
  });
}

describe("ko·en 사전", () => {
  test("ko 사전 파일마다 같은 자리에 en 사전 파일이 있고, 그 반대도 그렇다", () => {
    const koPaths = Object.keys(KO_MODULES);
    const enPaths = Object.keys(EN_MODULES);

    // 범위(shared UI·app·places·course·exploration·entry·guide 주제·guide 패널)가 다 잡혔는지 본다.
    expect(koPaths.length).toBeGreaterThanOrEqual(8);
    expect(enPaths.sort()).toEqual(koPaths.map(toEnPath).sort());
  });

  test("_KO 사전과 …Ko 함수마다 en 파일에 _EN·…En 짝이 있다", () => {
    for (const [koPath, koModule] of Object.entries(KO_MODULES)) {
      const enModule = EN_MODULES[toEnPath(koPath)] ?? {};
      const koNames = Object.keys(koModule).filter((name) => KO_EXPORT_SUFFIX.test(name));

      expect(koNames.length, koPath).toBeGreaterThan(0);
      for (const koName of koNames) {
        expect(enModule, `${koPath}#${koName}`).toHaveProperty(toEnExportName(koName));
        expect(typeof enModule[toEnExportName(koName)], `${koPath}#${koName}`).toBe(
          typeof koModule[koName]
        );
      }
    }
  });

  test("ko·en 사전의 키 목록이 같다(배열은 길이까지)", () => {
    for (const [name, ko, en] of getDictionaryPairs()) {
      expect(en, name).toBeDefined();
      expect(
        collectLeaves(en).map((leaf) => leaf.path),
        name
      ).toEqual(collectLeaves(ko).map((leaf) => leaf.path));
    }
  });

  test("같은 키의 값은 둘 다 문자열이거나, 인자 수가 같은 함수다", () => {
    for (const [name, ko, en] of getDictionaryPairs()) {
      const enLeaves = new Map(collectLeaves(en).map((leaf) => [leaf.path, leaf.value]));
      for (const { path, value } of collectLeaves(ko)) {
        const enValue = enLeaves.get(path);

        expect(typeof enValue, `${name}.${path}`).toBe(typeof value);
        if (typeof value === "function" && typeof enValue === "function") {
          expect(enValue.length, `${name}.${path}`).toBe(value.length);
        }
      }
    }
  });

  test("en 문구는 비어 있지 않고 한글이 없다(함수는 예시 인자로 부른 결과까지)", () => {
    for (const [name, , en] of getDictionaryPairs()) {
      for (const { path, value } of collectLeaves(en)) {
        const texts =
          typeof value === "function"
            ? callWithSamples(value as (...args: unknown[]) => unknown)
            : [value];

        expect(texts.length, `${name}.${path}`).toBeGreaterThan(0);
        for (const text of texts) {
          expect(typeof text, `${name}.${path}`).toBe("string");
          expect(String(text).trim(), `${name}.${path}`).not.toBe("");
          expect(String(text), `${name}.${path}`).not.toMatch(HANGUL);
        }
      }
    }
  });
});
