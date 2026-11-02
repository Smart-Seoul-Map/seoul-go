import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

import { ENTRY_MESSAGES_KO } from "../../src/features/entry-exploration/config/entryMessages.ko";
import {
  approachIntroPlace,
  INTRO_PLACE_NAME,
  mockIntroEdition,
  startIntro,
} from "./helpers/introEdition";

const MESSAGES = ENTRY_MESSAGES_KO;
const DESKTOP = { width: 1366, height: 900 };
// Wider than the 16:9 PC layout, so the scene uses the PC layout positions as they are.
const WIDE_DESKTOP = { width: 1800, height: 900 };
const EDITION_THEME_ID = "1786321258890";
const MAX_WALK_STEPS = 10;
// Canvas area kept clear of the number panel (bottom left) and toasts (bottom) when clicking.
// 위쪽 14%는 비워 둔다: 오른쪽 위 도움말 입구(REQ-F-009)가 장면 클릭을 받지 않게 한다.
const CLICK_AREA = { left: 0.05, right: 0.95, top: 0.14, bottom: 0.85 };
const DART_CLOSE_LABEL = "격자번호 다트 닫기";

type GroundPoint = { x: number; z: number };
type ScreenPoint = { x: number; y: number };
type IntroLayout = { edition: GroundPoint[]; objects: Record<string, GroundPoint> };
type MockPlace = { contentId: string; name: string; lng: number; lat: number };

// The same place as the intro helper; its numbers are 54 and 49.
const FIRST_PLACE: MockPlace = {
  contentId: "26_edition25_1",
  name: INTRO_PLACE_NAME,
  lng: 126.985085516,
  lat: 37.54532375,
};
// Edition slot 4 in the intro layout; its numbers are 55 and 48.
const SECOND_PLACE: MockPlace = {
  contentId: "25_edition25_6",
  name: "리움미술관",
  lng: 126.999294107,
  lat: 37.538461285,
};
// Places away from the walk between the intro spot and the archery range. Their images are screen
// anchors for the range, which has no DOM marker. editionIndex follows ENTRY_EDITION_MODELS.
const ANCHOR_PLACES = [
  { contentId: "25_edition25_6", editionIndex: 4 },
  { contentId: "25_edition25_24", editionIndex: 5 },
  { contentId: "26_edition25_14", editionIndex: 8 },
].map((place, index) => ({
  ...place,
  name: `기준 장소 ${index + 1}`,
  lng: 126.985085516,
  lat: 37.54532375,
}));

test.use({ actionTimeout: 10_000, launchOptions: { args: ["--enable-unsafe-swiftshader"] } });

test.describe("first entry", () => {
  // Start without the "guide seen" record that playwright.config.ts gives the other specs.
  test.use({ storageState: { cookies: [], origins: [] } });

  test("opens the three-step first-entry guide once and keeps it closed after reloading", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await mockIntroEdition(page);
    await page.setViewportSize(DESKTOP);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await startIntro(page);

    const guide = firstEntryGuide(page);
    const { next, confirm, pointerAction, stepText } = MESSAGES.firstEntryGuide;
    // Desktop Chrome has a mouse, so the first title says 클릭.
    const titles = [
      stepText.moveTitle.replace("{pointerAction}", pointerAction.mouse),
      stepText.numberTitle,
      stepText.dartTitle,
    ];
    await expect(guide).toBeVisible({ timeout: 20_000 });
    await expect(numberGuide(page)).toHaveCount(0);
    for (const [index, title] of titles.entries()) {
      // The accessible name joins the two title lines with a space.
      await expect(
        guide.getByRole("heading", { name: title.replace(/\n/g, " "), exact: true })
      ).toBeVisible();
      const action = index < titles.length - 1 ? next : confirm;
      await guide.getByRole("button", { name: action, exact: true }).click();
    }
    await expect(guide).toHaveCount(0);

    await page.reload({ waitUntil: "domcontentloaded" });
    await enterScene(page);
    // The guide opens together with the number panel, so a visible panel means it stayed closed.
    await expect(numberPanelTrigger(page)).toBeVisible();
    await expect(guide).toHaveCount(0);
  });
});

test("reopens the number guide from the ! button in my numbers", async ({ page }) => {
  test.setTimeout(120_000);
  await mockIntroEdition(page);
  await page.setViewportSize(DESKTOP);
  await startExploration(page);
  await expect(numberGuide(page)).toHaveCount(0);

  await page.getByRole("button", { name: "내 번호 열기, 0개 획득", exact: true }).click();
  for (let round = 0; round < 2; round += 1) {
    await page.getByRole("button", { name: "번호 안내", exact: true }).click();
    await expect(numberGuide(page)).toBeVisible();
    await expect(
      numberGuide(page).getByText(MESSAGES.numberGuide.clueLead, { exact: true })
    ).toBeVisible();
    await numberGuide(page).getByRole("button", { name: "닫기", exact: true }).click();
    await expect(numberGuide(page)).toHaveCount(0);
  }
});

test("tells why the start point draw is blocked without numbers", async ({ page }) => {
  test.setTimeout(120_000);
  await mockIntroEdition(page);
  await page.setViewportSize(DESKTOP);
  await startExploration(page);

  await page.getByRole("button", { name: "시작 지점 뽑기", exact: true }).click();

  await expect(
    page.getByText(MESSAGES.toast.rouletteNumberRequired, { exact: true })
  ).toBeVisible();
  await expect(page.getByText(MESSAGES.toast.numberRequired, { exact: true })).toHaveCount(0);
});

test("tells why the dart is blocked when walking into the archery range without numbers", async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000);
  await mockEditionPlaces(page, ANCHOR_PLACES);
  await page.setViewportSize(WIDE_DESKTOP);
  await startExploration(page);
  await expect(page.locator(".EntryEditionLandmark")).toHaveCount(ANCHOR_PLACES.length);

  await walkToArcheryRange(page, readPcIntroLayout(testInfo));

  await expect(page.getByText(MESSAGES.toast.numberRequired, { exact: true })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole("button", { name: DART_CLOSE_LABEL, exact: true })).toHaveCount(0);
});

test("Haechi explains the first numbers and stays hidden in the dart view", async ({ page }) => {
  test.setTimeout(180_000);
  await mockIntroEdition(page);
  await page.setViewportSize(DESKTOP);
  await startExploration(page);

  await approachIntroPlace(page);
  await closePlacePanel(page, INTRO_PLACE_NAME);
  await expect(page.getByText(MESSAGES.toast.numberReward, { exact: true })).toBeVisible();
  await expect(speechBubble(page)).toContainText(MESSAGES.speech.firstNumber([54, 49]));

  await page.getByRole("button", { name: MESSAGES.toast.numberRewardAction, exact: true }).click();

  await expect(page.getByRole("button", { name: DART_CLOSE_LABEL, exact: true })).toBeVisible({
    timeout: 20_000,
  });
  await expect(speechBubble(page)).toHaveCount(0);
});

test("Haechi does not explain the numbers again at a second place", async ({ page }) => {
  test.setTimeout(180_000);
  await mockEditionPlaces(page, [FIRST_PLACE, SECOND_PLACE]);
  await page.setViewportSize(DESKTOP);
  await startExploration(page);

  await approachIntroPlace(page);
  await closePlacePanel(page, FIRST_PLACE.name);
  await expect(speechBubble(page)).toContainText(MESSAGES.speech.firstNumber([54, 49]));
  // Let the first reward toast go so the second one cannot be mistaken for it.
  await expect(page.locator(".AppToast")).toHaveCount(0, { timeout: 10_000 });

  await walkToPlace(page, SECOND_PLACE);
  await closePlacePanel(page, SECOND_PLACE.name);

  await expect(page.getByRole("button", { name: /^내 번호 (열기|접기), 4개 획득$/ })).toBeVisible();
  await expect(page.getByText(MESSAGES.toast.numberReward, { exact: true })).toBeVisible();
  await expect(speechBubble(page)).toHaveCount(0);
});

function scene(page: Page) {
  return page.getByLabel("서울 탐방 공간", { exact: true });
}

function numberGuide(page: Page) {
  return page.getByRole("dialog", { name: MESSAGES.numberGuide.title, exact: true });
}

// The overlay is named by its current step title, so it is found by its class.
function firstEntryGuide(page: Page) {
  return page.locator('.entry-guide-overlay[role="dialog"]');
}

function numberPanelTrigger(page: Page) {
  return page.getByRole("button", { name: /^내 번호 열기, \d+개 획득$/ });
}

function placePanel(page: Page, name: string) {
  return page.getByRole("dialog", { name, exact: true });
}

function openPlacePanel(page: Page) {
  return page.locator('.PlaceDetailPanel[data-state="open"]');
}

function speechBubble(page: Page) {
  return page.locator(".AppSpeechBubble");
}

function landmark(page: Page, contentId: string) {
  return page.locator(
    `.EntryEditionLandmark[data-place-id="smart-seoul:${EDITION_THEME_ID}:${contentId}"]`
  );
}

async function startExploration(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await enterScene(page);
}

async function enterScene(page: Page): Promise<void> {
  await startIntro(page);
  await expect(scene(page)).toBeVisible({ timeout: 20_000 });
  // The canvas is visible while the intro movement still blocks input.
  await expect(scene(page)).not.toHaveAttribute("aria-busy", "true", { timeout: 45_000 });
}

async function closePlacePanel(page: Page, name: string): Promise<void> {
  const panel = placePanel(page, name);
  await expect(panel).toHaveAttribute("data-state", "open", { timeout: 15_000 });
  await panel.getByRole("button", { name: "장소 정보 닫기", exact: true }).click();
  await expect(openPlacePanel(page)).toHaveCount(0);
}

// Serves the given edition places instead of the helper's single place. Their models fail to load,
// so each place shows a clickable image (".EntryEditionLandmark").
async function mockEditionPlaces(page: Page, places: readonly MockPlace[]): Promise<void> {
  await mockIntroEdition(page);
  // Routes registered later run first, so these replace the helper's place list and model.
  await page.route("**/openapi/v5/**/public/themes/contents/ko?**", async (route) => {
    const themeId = new URL(route.request().url()).searchParams.get("theme_id");
    const body =
      themeId === EDITION_THEME_ID
        ? places.map((place) => ({
            COT_THEME_ID: themeId,
            COT_CONTS_ID: place.contentId,
            COT_CONTS_NAME: place.name,
            COT_GU_NAME: "용산구",
            COT_COORD_X: place.lng,
            COT_COORD_Y: place.lat,
            COT_IMG_MAIN_URL: "/test-entry-place.png",
          }))
        : [];
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        header: {
          resultCode: "200",
          PAGE_NO: "1",
          PAGE_COUNT: "1",
          PAGE_SIZE: "100",
          TOTAL_COUNT: String(body.length),
          DATA_COUNT: String(body.length),
        },
        body,
      },
    });
  });
  await page.route("**/models/places/*.glb", (route) => route.abort());
}

function readPcIntroLayout(testInfo: TestInfo): IntroLayout {
  const path = join(
    testInfo.project.testDir,
    "../../src/features/entry-exploration/config/entryIntroLayout.json"
  );
  return (JSON.parse(readFileSync(path, "utf8")) as { pc: IntroLayout }).pc;
}

async function readLandmarkAnchor(page: Page, contentId: string): Promise<ScreenPoint> {
  return landmark(page, contentId).evaluate((button) => {
    if (button.getClientRects().length === 0) throw new Error("The place image is not rendered");
    const bounds = button.getBoundingClientRect();
    // The image stands on the place, so its bottom center is the place's ground position.
    return { x: bounds.x + bounds.width / 2, y: bounds.bottom };
  });
}

// Returns the point itself when it is inside the click area, otherwise the farthest point toward it
// that stays inside. The camera follows the character, so the canvas center is where it stands.
async function clampToClickArea(
  page: Page,
  point: ScreenPoint
): Promise<{ point: ScreenPoint; inside: boolean }> {
  const box = await scene(page).boundingBox();
  if (!box) throw new Error("The entry scene has no visible bounds");
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const limit = {
    left: center.x - (box.x + box.width * CLICK_AREA.left),
    right: box.x + box.width * CLICK_AREA.right - center.x,
    up: center.y - (box.y + box.height * CLICK_AREA.top),
    down: box.y + box.height * CLICK_AREA.bottom - center.y,
  };
  const offset = { x: point.x - center.x, y: point.y - center.y };
  const scale = Math.min(
    1,
    offset.x > 0 ? limit.right / offset.x : offset.x < 0 ? limit.left / -offset.x : 1,
    offset.y > 0 ? limit.down / offset.y : offset.y < 0 ? limit.up / -offset.y : 1
  );

  return {
    point: { x: center.x + offset.x * scale, y: center.y + offset.y * scale },
    inside: scale === 1,
  };
}

async function waitForWalkToEnd(page: Page, contentId: string): Promise<void> {
  // The camera follows the character, so a place image stops moving once the walk ends.
  let previous = JSON.stringify(await readLandmarkAnchor(page, contentId));
  let stableReads = 0;
  await expect
    .poll(
      async () => {
        const current = JSON.stringify(await readLandmarkAnchor(page, contentId));
        stableReads = current === previous ? stableReads + 1 : 0;
        previous = current;
        return stableReads;
      },
      { timeout: 15_000, intervals: [200] }
    )
    .toBeGreaterThanOrEqual(3);
}

async function walkToPlace(page: Page, place: MockPlace): Promise<void> {
  const panel = placePanel(page, place.name);
  for (let step = 0; step < MAX_WALK_STEPS; step += 1) {
    if (await panel.isVisible()) return;
    const { point, inside } = await clampToClickArea(
      page,
      await readLandmarkAnchor(page, place.contentId)
    );
    if (inside) {
      await landmark(page, place.contentId).click();
      break;
    }
    await page.mouse.click(point.x, point.y);
    await waitForWalkToEnd(page, place.contentId);
  }
  await expect(panel).toBeVisible({ timeout: 15_000 });
}

// The orthographic camera maps the ground to the screen linearly, so the range's screen position is
// the same mix of anchor offsets on the screen as its layout position is on the ground.
function projectGroundToScreen(
  anchors: readonly { ground: GroundPoint; screen: ScreenPoint }[],
  target: GroundPoint
): ScreenPoint {
  const [origin, first, second] = anchors;
  const a = { x: first.ground.x - origin.ground.x, z: first.ground.z - origin.ground.z };
  const b = { x: second.ground.x - origin.ground.x, z: second.ground.z - origin.ground.z };
  const d = { x: target.x - origin.ground.x, z: target.z - origin.ground.z };
  const determinant = a.x * b.z - b.x * a.z;
  const u = (d.x * b.z - b.x * d.z) / determinant;
  const v = (a.x * d.z - d.x * a.z) / determinant;

  return {
    x:
      origin.screen.x +
      u * (first.screen.x - origin.screen.x) +
      v * (second.screen.x - origin.screen.x),
    y:
      origin.screen.y +
      u * (first.screen.y - origin.screen.y) +
      v * (second.screen.y - origin.screen.y),
  };
}

async function walkToArcheryRange(page: Page, layout: IntroLayout): Promise<void> {
  const range = layout.objects["archery-range"];
  for (let step = 0; step < MAX_WALK_STEPS; step += 1) {
    const anchors = await Promise.all(
      ANCHOR_PLACES.map(async (place) => ({
        ground: layout.edition[place.editionIndex],
        screen: await readLandmarkAnchor(page, place.contentId),
      }))
    );
    const { point, inside } = await clampToClickArea(page, projectGroundToScreen(anchors, range));
    await page.mouse.click(point.x, point.y);
    if (inside) return;
    await waitForWalkToEnd(page, ANCHOR_PLACES[0].contentId);
    await expect(
      openPlacePanel(page),
      "A place visited on the way would grant numbers"
    ).toHaveCount(0);
  }
  throw new Error("The archery range stayed out of the click area");
}
