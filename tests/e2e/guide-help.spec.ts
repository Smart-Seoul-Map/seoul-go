import { Buffer } from "node:buffer";
import { expect, test, type Page } from "@playwright/test";

import { ENTRY_MESSAGES_KO } from "../../src/features/entry-exploration/config/entryMessages.ko";
import { GUIDE_HELP_MESSAGES_KO } from "../../src/features/guide/config/guideHelpMessages.ko";
import { GUIDE_OWN_MESSAGES_KO } from "../../src/features/guide/config/guideMessages.ko";
import {
  approachIntroPlace,
  INTRO_PLACE_NAME,
  mockIntroEdition,
  startIntro,
} from "./helpers/introEdition";

// 메인지도(MapLibre)와 인트로(three.js)가 모두 WebGL을 쓰므로 소프트웨어 렌더링을 허용한다.
test.use({
  actionTimeout: 10_000,
  launchOptions: {
    args: ["--disable-gpu", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"],
  },
});

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const EDITION_THEME_ID = "1786321258890";
const FUTURE_HERITAGE_THEME_ID = "100032";
const POINT_A = { lat: 37.54532375, lng: 126.985085516 };
const POINT_B = { lat: 37.54532375, lng: 126.9865 };
const MARKER_B_LABEL = "기준 장소 B 2026년 선정 장소로 이동";
const SELECTION_YEAR_HELP_LABEL = "서울에디션 연도 도움말";
const SEOUL_EDITION25_QUESTION = GUIDE_OWN_MESSAGES_KO["concept.seoulEdition25.question"];
const SEOUL_EDITION25_ANSWER = GUIDE_OWN_MESSAGES_KO["concept.seoulEdition25.answer"];
const TRANSPARENT_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
  "base64"
);
const DECODABLE_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==",
  "base64"
);

type LatLng = { lat: number; lng: number };

function row(id: string, name: string, themeId: string, position: LatLng, distance = 0) {
  return {
    COT_CONTS_ID: id,
    COT_CONTS_NAME: name,
    COT_THEME_ID: themeId,
    COT_COORD_X: position.lng,
    COT_COORD_Y: position.lat,
    COT_GU_NAME: "용산구",
    COT_VALUE_01: "장소 소개",
    COT_IMG_MAIN_URL: "/images/seoul-characters/hachi.png",
    DIST: distance,
  };
}

function getThemeRows(themeId: string) {
  if (themeId === EDITION_THEME_ID) {
    return [
      row("25_edition25_1", "기준 장소 A", EDITION_THEME_ID, POINT_A),
      row("26_edition25_1", "기준 장소 B", EDITION_THEME_ID, POINT_B),
    ];
  }
  if (themeId === FUTURE_HERITAGE_THEME_ID) {
    return [1, 2, 3].map((index) =>
      row(
        `A-${index}`,
        `연계 장소 ${index}`,
        FUTURE_HERITAGE_THEME_ID,
        { lat: 37.546 + index * 0.0003, lng: 126.985 },
        index / 1000
      )
    );
  }

  return [];
}

// 타일·장소 API·장소 이미지를 가짜 응답으로 바꿔 메인지도를 네트워크 없이 띄운다.
// withCourse이면 서울에디션25 장소 하나를 코스에 담아 둔 상태로 시작해 근처 추천을 쓸 수 있게 한다.
async function mockMainMap(page: Page, { withCourse = false } = {}): Promise<void> {
  if (withCourse) {
    await page.addInitScript(
      ({ edition, pointA }) => {
        if (localStorage.getItem("seoul-go:stamp-course:v1")) return;
        localStorage.setItem(
          "seoul-go:stamp-course:v1",
          JSON.stringify({
            version: 1,
            places: [
              {
                id: `smart-seoul:${edition}:25_edition25_1`,
                name: "기준 장소 A",
                themeId: edition,
                position: pointA,
                addedAt: "2026-01-01T00:00:00.000Z",
              },
            ],
          })
        );
      },
      { edition: EDITION_THEME_ID, pointA: POINT_A }
    );
  }
  await page.route("**/api/smart-seoul-map/tms/**", (route) =>
    route.fulfill({ body: TRANSPARENT_PNG, contentType: "image/png" })
  );
  await page.route("https://map.seoul.go.kr/images/seoul-characters/hachi.png", (route) =>
    route.fulfill({ body: DECODABLE_PNG, contentType: "image/png" })
  );
  await page.route("**/openapi/v5/**/public/themes/contents/ko?**", async (route) => {
    const params = new URL(route.request().url()).searchParams;
    const rows = getThemeRows(params.get("theme_id") ?? "");
    const total = rows.length;
    await route.fulfill({
      json: {
        header: {
          resultCode: total ? "200" : "100",
          TOTAL_COUNT: total,
          PAGE_COUNT: total ? 1 : 0,
          PAGE_NO: total ? Number(params.get("page_no")) : 0,
          PAGE_SIZE: total ? 100 : 0,
        },
        body: rows,
      },
    });
  });
}

async function openMainMap(page: Page): Promise<void> {
  await page.goto(`/exploration?lat=${POINT_B.lat}&lng=${POINT_B.lng}`);
  await expect(page.getByRole("button", { name: MARKER_B_LABEL })).toBeVisible({
    timeout: 20_000,
  });
}

async function startIntroExploration(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await startIntro(page);
  const scene = page.getByLabel("서울 탐방 공간", { exact: true });
  await expect(scene).toBeVisible({ timeout: 20_000 });
  // 인트로 이동이 끝나기 전에는 장면이 입력을 막는다.
  await expect(scene).not.toHaveAttribute("aria-busy", "true", { timeout: 45_000 });
}

function helpPanel(page: Page) {
  return page.getByRole("dialog", { name: GUIDE_HELP_MESSAGES_KO.panelTitle, exact: true });
}

async function expectHelpAnswer(page: Page, question: string, answer: string): Promise<void> {
  const panel = helpPanel(page);
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("heading", { level: 3, name: question, exact: true })).toBeVisible();
  await expect(panel.getByText(answer, { exact: true })).toBeVisible();
}

// 정해진 시간 동안 안내 말풍선이 한 번도 접히지 않았는지 본다(캐릭터가 걷기 시작하면 접힌다).
// 로딩을 기다리는 지연이 아니라 범위를 정한 부정 확인이다.
async function expectCalloutToStayOpen(page: Page): Promise<void> {
  const closed = await page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        const callout = document.querySelector(".ExplorationMapCallout");
        let wasClosed = callout?.getAttribute("data-open") !== "true";
        const observer = new MutationObserver(() => {
          wasClosed ||= callout?.getAttribute("data-open") !== "true";
        });
        if (callout) {
          observer.observe(callout, { attributes: true, attributeFilter: ["data-open"] });
        }
        setTimeout(() => {
          observer.disconnect();
          resolve(wasClosed);
        }, 1_000);
      })
  );
  expect(closed, "The character moved while typing in the help input").toBe(false);
}

test.describe("메인지도", () => {
  test.use({ viewport: DESKTOP });

  test("서울에디션25 배지 옆 '?'는 서울에디션25 답을 바로 연다", async ({ page }) => {
    await mockMainMap(page);
    await openMainMap(page);

    await page.getByRole("button", { name: "서울에디션25 도움말", exact: true }).click();

    await expectHelpAnswer(page, SEOUL_EDITION25_QUESTION, SEOUL_EDITION25_ANSWER);
  });

  test("근처 추천 카드의 테마 옆 '?'는 그 테마 답을 바로 연다", async ({ page }) => {
    await mockMainMap(page, { withCourse: true });
    await openMainMap(page);
    await page.getByRole("button", { name: "근처 추천", exact: true }).click();
    const linkedPanel = page.getByRole("dialog", { name: "서울에디션25 장소", exact: true });
    await expect(linkedPanel.getByRole("listitem")).toHaveCount(3);

    await linkedPanel
      .getByRole("button", { name: "서울 미래유산 도움말", exact: true })
      .first()
      .click();

    await expectHelpAnswer(
      page,
      GUIDE_OWN_MESSAGES_KO["theme.100032.question"],
      GUIDE_OWN_MESSAGES_KO["theme.100032.answer"]
    );
    await expect(linkedPanel).toBeVisible();
  });

  test("장소 상세의 연도 배지 옆 '?'는 장소 패널을 닫지 않고 서울에디션25 답을 연다", async ({
    page,
  }) => {
    await mockMainMap(page);
    await openMainMap(page);
    await page.getByRole("button", { name: MARKER_B_LABEL }).click();
    const placePanel = page.getByRole("dialog", { name: "기준 장소 B", exact: true });
    await expect(placePanel).toBeVisible({ timeout: 10_000 });

    await placePanel.getByRole("button", { name: SELECTION_YEAR_HELP_LABEL, exact: true }).click();

    await expectHelpAnswer(page, SEOUL_EDITION25_QUESTION, SEOUL_EDITION25_ANSWER);
    await expect(placePanel).toBeVisible();
  });

  test("입구 입력창에 글자를 치는 동안 캐릭터가 움직이지 않는다", async ({ page }) => {
    await mockMainMap(page);
    await openMainMap(page);
    const callout = page.locator(".ExplorationMapCallout");
    await expect(callout).toHaveAttribute("data-open", "true");
    const entryInput = page.getByRole("textbox", {
      name: GUIDE_HELP_MESSAGES_KO.inputLabel,
      exact: true,
    });

    await entryInput.click();
    await page.keyboard.down("w");
    await page.keyboard.down("ArrowUp");
    await expectCalloutToStayOpen(page);
    await page.keyboard.up("ArrowUp");
    await page.keyboard.up("w");
    await entryInput.pressSequentially("asd");
    await expectCalloutToStayOpen(page);
    await entryInput.fill("오늘 점심 뭐 먹지");
    await entryInput.press("Enter");

    await expect(
      helpPanel(page).getByText(GUIDE_HELP_MESSAGES_KO.unknown, { exact: true })
    ).toBeVisible();
    await expect(callout).toHaveAttribute("data-open", "true");

    // 대조군: 지도에 포커스를 두고 같은 키를 누르면 캐릭터가 걸어 안내 말풍선이 접힌다.
    await page.keyboard.press("Escape");
    await expect(helpPanel(page)).toHaveCount(0);
    await page.locator(".map-stage").focus();
    await page.keyboard.down("w");
    await expect(callout).toHaveAttribute("data-open", "false", { timeout: 10_000 });
    await page.keyboard.up("w");
  });

  test("도움말 패널은 닫기 버튼·Esc·패널 밖 누르기로 닫힌다", async ({ page }) => {
    await mockMainMap(page);
    await openMainMap(page);
    const openButton = page.getByRole("button", {
      name: GUIDE_HELP_MESSAGES_KO.openButton,
      exact: true,
    });
    const panel = helpPanel(page);

    await openButton.click();
    await expect(panel).toBeVisible();
    await panel.getByRole("button", { name: "닫기", exact: true }).click();
    await expect(panel).toHaveCount(0);

    await openButton.click();
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);

    await openButton.click();
    await expect(panel).toBeVisible();
    // 지도 왼쪽 가운데 아래의 빈 곳(배지·안내·코스 요약·장소 마커와 떨어진 곳).
    const map = await page.locator(".map-stage").boundingBox();
    if (!map) throw new Error("The map has no visible bounds");
    await page.mouse.click(map.x + map.width * 0.15, map.y + map.height * 0.6);
    await expect(panel).toHaveCount(0);
  });
});

test.describe("메인지도 모바일 390×844 (눈 확인 보조)", () => {
  test.use({ viewport: MOBILE });

  test("입구는 아이콘만 보이고 패널은 아래 시트로 열리며 입력 글자는 16px 이상이다", async ({
    page,
  }) => {
    await mockMainMap(page);
    await openMainMap(page);

    await expect(page.locator('.GuideQuestionForm[data-variant="entry"]')).toBeHidden();
    await page
      .getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.openButton, exact: true })
      .click();

    const panel = helpPanel(page);
    await expect(panel).toHaveAttribute("data-presentation", "bottom-sheet");
    const fontSize = await panel
      .getByRole("textbox", { name: GUIDE_HELP_MESSAGES_KO.inputLabel, exact: true })
      .evaluate((input) => parseFloat(getComputedStyle(input).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(16);
  });
});

test.describe("인트로", () => {
  test.use({ viewport: DESKTOP });

  test("장소 상세의 연도 배지 옆 '?'는 서울에디션25 답을 연다", async ({ page }) => {
    test.setTimeout(120_000);
    await mockIntroEdition(page);
    await startIntroExploration(page);
    await approachIntroPlace(page);
    const placePanel = page.getByRole("dialog", { name: INTRO_PLACE_NAME, exact: true });
    await expect(placePanel).toBeVisible({ timeout: 15_000 });

    await placePanel.getByRole("button", { name: SELECTION_YEAR_HELP_LABEL, exact: true }).click();

    await expectHelpAnswer(page, SEOUL_EDITION25_QUESTION, SEOUL_EDITION25_ANSWER);
    await expect(placePanel).toBeVisible();
  });

  test("번호 안내 팝업의 '도움말 보기'는 안내를 닫고 도움말 패널을 연다", async ({ page }) => {
    test.setTimeout(120_000);
    await mockIntroEdition(page);
    await startIntroExploration(page);
    await page.getByRole("button", { name: "내 번호 열기, 0개 획득", exact: true }).click();
    await page.getByRole("button", { name: "번호 안내", exact: true }).click();
    const numberGuide = page.getByRole("dialog", {
      name: ENTRY_MESSAGES_KO.numberGuide.title,
      exact: true,
    });
    await expect(numberGuide).toBeVisible();

    await numberGuide
      .getByRole("button", { name: ENTRY_MESSAGES_KO.numberGuide.helpLink, exact: true })
      .click();

    await expect(numberGuide).toHaveCount(0);
    const panel = helpPanel(page);
    await expect(panel).toBeVisible();
    // 모은 번호가 0개라 '번호는 어떻게 받나요?'가 첫 칩이다.
    await expect(panel.locator(".GuideHelpChip").first()).toHaveText(
      GUIDE_OWN_MESSAGES_KO["usage.getNumbers.question"]
    );
  });
});
