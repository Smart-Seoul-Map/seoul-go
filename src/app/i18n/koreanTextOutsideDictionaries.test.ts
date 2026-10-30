import ts from "typescript";
import { describe, expect, test } from "vitest";

// 모든 소스를 글자 그대로 읽어 문자열·템플릿·JSX 글자만 본다(주석은 저절로 빠지고 가 같은 이스케이프는 잡힌다).
const SOURCES = import.meta.glob<string>("/src/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
});

const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;
// 테스트·스토리·테스트 도구·편집기(app/dev)·한국어 사전은 검사하지 않는다.
const EXCLUDED_PATH = /\.test\.|\.stories\.|\/testing\/|^\/src\/app\/dev\/|Messages\.ko\.ts$/;
// 사전 밖에 한국어를 두는 파일과 이유. 한국어가 없어지면 목록에서도 지운다(아래 테스트가 확인).
const ALLOWED_KOREAN_FILES: Readonly<Record<string, string>> = {
  "/src/features/guide/config/guideTopics.ts":
    "분류용 hint·examples·keywords(화면에 안 나옴, REQ-F-008 주제 파일 구조 고정)",
  "/src/features/guide/domain/guideAiPrompt.ts": "AI 지시문 안의 서비스 이름",
  "/src/features/guide/domain/guideTopic.ts": "'확인 필요' 출처 표시(화면에 안 나옴)",
  "/src/shared/lib/i18n/locale.ts": "언어 이름은 그 언어로 적는다('한', '한국어')",
  "/src/shared/constants/seoulDistrict.ts": "자치구 한국어 이름 = API 필터 키(영어 화면은 nameEn)",
  "/src/features/places/config/placeThemeConfig.ts":
    "스마트서울맵 테마 원래 이름(영어 화면은 nameEn)",
  "/src/features/entry-exploration/config/entryAssetPlaces.ts":
    "에셋 장소 이름(고유명사, 영어 화면은 로마자 줄)",
  "/src/features/entry-exploration/config/seoulGridNumberConfig.ts":
    "국가지점번호 글자 기호(가~하)",
  "/src/features/places/application/placeThemeProgress.ts":
    "'방문지' 항목은 지금 화면에서 걸러져 보이지 않는다",
  "/src/shared/constants/externalSearch.ts": "라벨을 쓰는 화면이 없다",
};

type TextNode =
  | ts.StringLiteral
  | ts.NoSubstitutionTemplateLiteral
  | ts.TemplateHead
  | ts.TemplateMiddle
  | ts.TemplateTail
  | ts.JsxText;

function isTextNode(node: ts.Node): node is TextNode {
  return (
    ts.isStringLiteral(node) ||
    ts.isNoSubstitutionTemplateLiteral(node) ||
    ts.isTemplateHead(node) ||
    ts.isTemplateMiddle(node) ||
    ts.isTemplateTail(node) ||
    ts.isJsxText(node)
  );
}

// 한국어가 든 글자를 `파일:줄: 문구`로 돌려준다.
function findKoreanTexts(path: string, source: string): string[] {
  const scriptKind = path.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, scriptKind);
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (isTextNode(node) && HANGUL.test(node.text)) {
      const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
      found.push(`${path}:${line + 1}: ${node.text.trim()}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  return found;
}

const SCANNED_SOURCES = Object.entries(SOURCES).filter(([path]) => !EXCLUDED_PATH.test(path));

describe("사전 밖 한국어 화면 문구", () => {
  test("검사기는 주석을 빼고 문자열·템플릿·JSX 글자와 이스케이프된 한글을 잡는다", () => {
    const source = [
      "// 주석의 한국어는 화면 문구가 아니다",
      'const escaped = "\\uAC00";',
      "const template = `${count}개`;",
      "const view = <p>안녕</p>;",
      'const english = "Hello";',
    ].join("\n");

    expect(findKoreanTexts("/src/sample.tsx", source)).toEqual([
      "/src/sample.tsx:2: 가",
      "/src/sample.tsx:3: 개",
      "/src/sample.tsx:4: 안녕",
    ]);
  });

  test("사전·허용 목록 밖 소스에 한국어 문구가 없다", () => {
    expect(SCANNED_SOURCES.length).toBeGreaterThan(100);

    const found = SCANNED_SOURCES.filter(([path]) => !(path in ALLOWED_KOREAN_FILES)).flatMap(
      ([path, source]) => findKoreanTexts(path, source)
    );

    expect(found).toEqual([]);
  }, 30_000);

  test("허용 목록의 파일은 실제로 있고 아직 한국어가 남아 있다", () => {
    for (const path of Object.keys(ALLOWED_KOREAN_FILES)) {
      const source = SOURCES[path];

      expect(source, `${path}: 파일이 없다`).toBeDefined();
      expect(EXCLUDED_PATH.test(path), `${path}: 검사 제외 경로다`).toBe(false);
      expect(
        findKoreanTexts(path, source ?? "").length,
        `${path}: 한국어가 없으니 허용 목록에서 지운다`
      ).toBeGreaterThan(0);
    }
  });
});
