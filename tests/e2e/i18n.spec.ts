import { expect, test, type Locator, type Page } from "@playwright/test";

import { APP_MESSAGES_EN } from "../../src/app/i18n/appMessages.en";
import { APP_MESSAGES_KO } from "../../src/app/i18n/appMessages.ko";
import { COURSE_MESSAGES_EN } from "../../src/features/course/config/courseMessages.en";
import { COURSE_MESSAGES_KO } from "../../src/features/course/config/courseMessages.ko";
import { MAX_STAMP_COURSE_PLACES } from "../../src/features/course/domain/stampCourse";
import { ENTRY_MESSAGES_EN } from "../../src/features/entry-exploration/config/entryMessages.en";
import { ENTRY_MESSAGES_KO } from "../../src/features/entry-exploration/config/entryMessages.ko";
import { EXPLORATION_MESSAGES_EN } from "../../src/features/exploration/config/explorationMessages.en";
import { EXPLORATION_MESSAGES_KO } from "../../src/features/exploration/config/explorationMessages.ko";
import { LOCALE_LABELS, type Locale } from "../../src/shared/lib/i18n/locale";
import { LOCALE_STORAGE_KEY } from "../../src/shared/lib/i18n/localeStorage";
import {
  approachIntroPlace,
  INTRO_PLACE_NAME,
  mockIntroEdition,
  startIntro,
} from "./helpers/introEdition";

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
// /exploration/districts/10 is Seodaemun-gu.
const DISTRICT_ID = 10;
const DISTRICT = { ko: "서대문구", en: "Seodaemun-gu" };
const COURSE_PLACES = [
  { id: "smart-seoul:1786321258890:i18n-1", name: "경복궁" },
  { id: "smart-seoul:1786321258890:i18n-2", name: "덕수궁" },
];
const NO_RELOAD_MARKER = "__seoulGoI18nNoReload";

function localeButton(page: Page, locale: Locale): Locator {
  return page.getByRole("button", { name: LOCALE_LABELS[locale].name, exact: true });
}

function startButton(page: Page, locale: Locale): Locator {
  const name = locale === "en" ? ENTRY_MESSAGES_EN.scene.start : ENTRY_MESSAGES_KO.scene.start;

  return page.getByRole("button", { name, exact: true });
}

function readStoredLocale(page: Page): Promise<string | null> {
  return page.evaluate((key) => localStorage.getItem(key), LOCALE_STORAGE_KEY);
}

// 언어를 바꿀 때 새로고침하지 않았는지 보려고 창에 표시를 남긴다(새로고침하면 지워진다).
async function markWindow(page: Page): Promise<void> {
  await page.evaluate((marker) => {
    (window as unknown as Record<string, boolean>)[marker] = true;
  }, NO_RELOAD_MARKER);
}

function isWindowMarked(page: Page): Promise<boolean> {
  return page.evaluate(
    (marker) => (window as unknown as Record<string, boolean>)[marker] === true,
    NO_RELOAD_MARKER
  );
}

async function mockDistrictExploration(page: Page): Promise<void> {
  await page.addInitScript((places) => {
    if (localStorage.getItem("seoul-go:stamp-course:v1")) return;
    localStorage.setItem(
      "seoul-go:stamp-course:v1",
      JSON.stringify({
        version: 1,
        places: places.map((place, index) => ({
          ...place,
          themeId: "1786321258890",
          position: { lat: 37.579617, lng: 126.977041 },
          addedAt: `2026-10-30T00:00:0${index}.000Z`,
        })),
      })
    );
  }, COURSE_PLACES);
  await page.route("**/openapi/v5/**", (route) =>
    route.fulfill({
      json: { header: { resultCode: "200" }, body: [] },
      headers: { "Access-Control-Allow-Origin": "*" },
    })
  );
  await page.route("**/api/smart-seoul-map/**", (route) => route.abort());
}

// 글자가 잘려 가로로 넘치는 요소가 없는지 본다(요소와 그 안쪽 모두).
async function expectNoHorizontalOverflow(locator: Locator): Promise<void> {
  const overflowing = await locator.evaluate((root) =>
    [root, ...Array.from(root.querySelectorAll("*"))]
      .filter((element) => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1)
      .map((element) => `${element.tagName}.${element.className}: ${element.textContent}`)
  );

  expect(overflowing).toEqual([]);
}

async function enterIntroScene(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await startIntro(page);
  const scene = page.getByLabel(ENTRY_MESSAGES_KO.scene.space, { exact: true });
  await expect(scene).toBeVisible({ timeout: 20_000 });
  // The canvas is visible while the intro movement still blocks input.
  await expect(scene).not.toHaveAttribute("aria-busy", "true", { timeout: 45_000 });
}

test.describe("first screen language", () => {
  test.describe("English browser", () => {
    test.use({ locale: "en-US" });

    test("starts in English and does not store the detected language", async ({ page }) => {
      await mockIntroEdition(page);
      await page.goto("/", { waitUntil: "domcontentloaded" });

      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page).toHaveTitle(APP_MESSAGES_EN.documentTitle);
      await expect(startButton(page, "en")).toBeVisible({ timeout: 20_000 });
      await expect(startButton(page, "ko")).toHaveCount(0);
      await expect(localeButton(page, "en")).toHaveAttribute("aria-pressed", "true");
      await expect(localeButton(page, "ko")).toHaveAttribute("aria-pressed", "false");
      expect(await readStoredLocale(page)).toBeNull();
    });
  });

  test.describe("Korean browser", () => {
    test.use({ locale: "ko-KR" });

    test("starts in Korean", async ({ page }) => {
      await mockIntroEdition(page);
      await page.goto("/", { waitUntil: "domcontentloaded" });

      await expect(page.locator("html")).toHaveAttribute("lang", "ko");
      await expect(page).toHaveTitle(APP_MESSAGES_KO.documentTitle);
      await expect(startButton(page, "ko")).toBeVisible({ timeout: 20_000 });
      await expect(startButton(page, "en")).toHaveCount(0);
      await expect(localeButton(page, "ko")).toHaveAttribute("aria-pressed", "true");
      expect(await readStoredLocale(page)).toBeNull();
    });
  });
});

test.describe("language switch", () => {
  test.use({ locale: "ko-KR" });

  test("keeps the chosen language and <html lang> after reloading", async ({ page }) => {
    await mockIntroEdition(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(startButton(page, "ko")).toBeVisible({ timeout: 20_000 });

    await localeButton(page, "en").click();

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveTitle(APP_MESSAGES_EN.documentTitle);
    await expect(startButton(page, "en")).toBeVisible();
    expect(await readStoredLocale(page)).toBe("en");

    await page.reload({ waitUntil: "domcontentloaded" });

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(startButton(page, "en")).toBeVisible({ timeout: 20_000 });
    await expect(localeButton(page, "en")).toHaveAttribute("aria-pressed", "true");
    expect(await readStoredLocale(page)).toBe("en");

    await localeButton(page, "ko").click();

    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await expect(startButton(page, "ko")).toBeVisible();
    expect(await readStoredLocale(page)).toBe("ko");
  });

  test("keeps the started intro and collected numbers when switching", async ({ page }) => {
    test.setTimeout(180_000);
    await mockIntroEdition(page);
    await page.setViewportSize(DESKTOP);
    await enterIntroScene(page);
    await approachIntroPlace(page);
    const placePanel = page.getByRole("dialog", { name: INTRO_PLACE_NAME, exact: true });
    await expect(placePanel).toHaveAttribute("data-state", "open", { timeout: 15_000 });
    await placePanel
      .getByRole("button", { name: APP_MESSAGES_KO.entryPlaceClose, exact: true })
      .click();
    await expect(
      page.getByText(ENTRY_MESSAGES_KO.toast.numberReward, { exact: true })
    ).toBeVisible();
    await markWindow(page);

    await localeButton(page, "en").click();

    const numbers = ENTRY_MESSAGES_EN.numbersPanel;
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    // The scene keeps its explored state instead of going back to the start screen.
    await expect(page.getByLabel(ENTRY_MESSAGES_EN.scene.space, { exact: true })).toBeVisible();
    await expect(startButton(page, "en")).toHaveCount(0);
    await expect(
      page
        .getByRole("button", { name: numbers.toggle(true, 2), exact: true })
        .or(page.getByRole("button", { name: numbers.toggle(false, 2), exact: true }))
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: ENTRY_MESSAGES_EN.scene.visitPlace(INTRO_PLACE_NAME),
        exact: true,
      })
    ).toHaveCount(1);
    await expect(
      page.getByRole("button", { name: ENTRY_MESSAGES_EN.page.startPointButton, exact: true })
    ).toBeVisible();
    expect(await isWindowMarked(page)).toBe(true);
  });

  test("keeps the stamp course on the main map when switching", async ({ page }) => {
    await mockDistrictExploration(page);
    await page.setViewportSize(DESKTOP);
    await page.goto(`/exploration/districts/${DISTRICT_ID}`, { waitUntil: "domcontentloaded" });
    await expect(
      page.getByText(
        COURSE_MESSAGES_KO.summary.count(COURSE_PLACES.length, MAX_STAMP_COURSE_PLACES),
        { exact: true }
      )
    ).toBeVisible({ timeout: 20_000 });
    await expect(
      page.getByLabel(EXPLORATION_MESSAGES_KO.districtBadge(DISTRICT.ko), { exact: true })
    ).toBeVisible();
    await markWindow(page);
    // 언어를 바꿔도 지도를 다시 만들지 않아야 한다(REQ-F-011 R2). 다시 만들면 캔버스가 새로 생겨 표시가 사라진다.
    await page
      .locator(".maplibregl-canvas")
      .evaluate((canvas) => canvas.setAttribute("data-e2e-before-locale-switch", ""));

    await localeButton(page, "en").click();

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByText(
        COURSE_MESSAGES_EN.summary.count(COURSE_PLACES.length, MAX_STAMP_COURSE_PLACES),
        { exact: true }
      )
    ).toBeVisible();
    await expect(
      page.getByLabel(EXPLORATION_MESSAGES_EN.districtBadge(DISTRICT.en), { exact: true })
    ).toBeVisible();
    expect(await isWindowMarked(page)).toBe(true);
    await expect(page.locator(".maplibregl-canvas[data-e2e-before-locale-switch]")).toHaveCount(1);

    await page.getByRole("button", { name: COURSE_MESSAGES_EN.summary.open, exact: true }).click();
    const coursePanel = page.getByRole("dialog", { name: COURSE_MESSAGES_EN.panel.title });
    await expect(coursePanel).toBeVisible();
    // Place names stay in Korean on the English screen.
    for (const place of COURSE_PLACES) {
      await expect(coursePanel).toContainText(place.name);
    }
  });
});

// 눈 확인을 돕는 보조 검사: 영어 문구가 자리를 넘어 잘리지 않는지 본다. 최종 판단은 눈 확인이다.
test.describe("English text fits", () => {
  test.use({ locale: "en-US" });

  for (const viewport of [
    { name: "mobile", ...MOBILE },
    { name: "desktop", ...DESKTOP },
  ]) {
    test(`${viewport.name}: intro buttons and the course summary are not cut off`, async ({
      page,
    }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(viewport);
      await mockIntroEdition(page);
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      const start = startButton(page, "en");
      await expect(start).toBeEnabled({ timeout: 45_000 });
      await start.focus();
      await page.keyboard.press("Enter");
      await expect(
        page.getByLabel(ENTRY_MESSAGES_EN.scene.space, { exact: true })
      ).not.toHaveAttribute("aria-busy", "true", { timeout: 45_000 });

      await expectNoHorizontalOverflow(
        page.getByRole("button", { name: ENTRY_MESSAGES_EN.page.startPointButton, exact: true })
      );
      await expectNoHorizontalOverflow(
        page.getByRole("button", { name: ENTRY_MESSAGES_EN.numbersPanel.toggle(false, 0) })
      );
      await expectNoHorizontalOverflow(page.locator(".AppLocaleSwitch"));

      await mockDistrictExploration(page);
      await page.goto(`/exploration/districts/${DISTRICT_ID}`, { waitUntil: "domcontentloaded" });
      const summary = page.locator(".StampCourseSummary").first();
      await expect(summary).toContainText(
        COURSE_MESSAGES_EN.summary.count(COURSE_PLACES.length, MAX_STAMP_COURSE_PLACES),
        {
          timeout: 20_000,
        }
      );
      await expectNoHorizontalOverflow(summary);
    });
  }
});
