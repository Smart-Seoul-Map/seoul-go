import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useEffect } from "react";
import type { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { UseEntryExplorationThreeSceneOptions } from "../application/useEntryExplorationThreeScene";
import { EntryExplorationPage, type EntryExplorationPageProps } from "./EntryExplorationPage";
import { AppToastProvider } from "@shared/ui/toast";
import { entryNumberRewardStore } from "../application/useEntryNumberRewardStore";
import { loadEntryNumberRewards } from "../data/entryNumberRewardStorage";
import { ENTRY_TEST_PLACES } from "../testing/entryEditionFixtures";
import { DEFAULT_LOCALE } from "@shared/lib/i18n/locale";
import { localeStore } from "@shared/lib/i18n/localeStore";
import { ENTRY_HANOK_PLACE, ENTRY_HANOK_PLACE_ID } from "../config/entryAssetPlaces";
import { ENTRY_MESSAGES_EN } from "../config/entryMessages.en";
import { ENTRY_MESSAGES_KO } from "../config/entryMessages.ko";
import { ENTRY_GUIDE_SEEN_STORAGE_KEY } from "../data/entryGuideStorage";
const FIRST_PLACE_ID = ENTRY_TEST_PLACES[0].id;
const SECOND_PLACE_ID = ENTRY_TEST_PLACES[1].id;
const FIRST_REWARD = { placeId: FIRST_PLACE_ID, placeName: "해방촌신흥시장", east: 54, north: 49 };
const SECOND_REWARD = { placeId: SECOND_PLACE_ID, placeName: "리움미술관", east: 55, north: 48 };
const TOAST_MESSAGE = "번호를 추가했어요";
const DART_TOAST_ACTION = "다트게임하기";
import {
  createEntryExplorationSceneInteractionControllers,
  type CreateEntryExplorationSceneInteractionControllersOptions,
} from "../application/createEntryExplorationSceneInteractionControllers";
import { createEntryNumberRewardStore } from "../application/entryNumberRewardStore";

let gridOptions: CreateEntryExplorationSceneInteractionControllersOptions;

let introStartHandler: UseEntryExplorationThreeSceneOptions["onIntroStart"];
let placeVisits: UseEntryExplorationThreeSceneOptions["placeVisits"];
let dismissPlaceFromBackground: UseEntryExplorationThreeSceneOptions["onPlacePanelDismiss"];
let characterMovingChange: UseEntryExplorationThreeSceneOptions["onCharacterMovingChange"];
let speechAnchor: UseEntryExplorationThreeSceneOptions["characterSpeechAnchor"];

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));

vi.mock("@shared/lib/analytics/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@shared/lib/analytics/analytics")>()),
  track: trackMock,
}));

vi.mock("../application/createEntryExplorationSceneInteractionControllers", () => ({
  createEntryExplorationSceneInteractionControllers: vi.fn((options) => {
    gridOptions = options;

    return [];
  }),
}));

vi.mock("../application/useEntryExplorationThreeScene", () => ({
  useEntryExplorationThreeScene: ({
    createSceneInteractionControllers,
    onIntroStart,
    placeVisits: visits,
    onPlacePanelDismiss,
    onCharacterMovingChange,
    characterSpeechAnchor,
  }: UseEntryExplorationThreeSceneOptions) => {
    placeVisits = visits;
    introStartHandler = onIntroStart;
    dismissPlaceFromBackground = onPlacePanelDismiss;
    characterMovingChange = onCharacterMovingChange;
    speechAnchor = characterSpeechAnchor;
    useEffect(() => {
      const controllers = createSceneInteractionControllers();
      return () => controllers.forEach((controller) => controller.dispose());
    }, [createSceneInteractionControllers]);
  },
}));

describe("EntryExplorationPage", () => {
  test("explains how to unlock the grid when entry is rejected", () => {
    renderEntryExplorationPage();
    startExploration();
    expect(gridOptions.getCollectedNumbers?.()).toEqual([]);
    act(() => gridOptions.onDartEntryBlocked?.());
    expect(screen.getByText(ENTRY_MESSAGES_KO.toast.numberRequired)).toBeTruthy();
  });

  test("explains how to unlock the grid when the roulette entry is rejected", () => {
    renderEntryExplorationPage();
    startExploration();
    trackMock.mockClear();
    act(() => gridOptions.onRouletteEntryBlocked?.());
    expect(screen.getByText(ENTRY_MESSAGES_KO.toast.rouletteNumberRequired)).toBeTruthy();
    expect(screen.queryByText(ENTRY_MESSAGES_KO.toast.numberRequired)).toBeNull();
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({ name: "entry_roulette_blocked" });
  });

  test("passes restored numbers to the dart and adds new numbers only after the place panel closes", () => {
    entryNumberRewardStore.setState({ rewards: [FIRST_REWARD] });
    renderEntryExplorationPage();
    startExploration();
    const getNumbers = gridOptions.getCollectedNumbers;
    expect(getNumbers?.()).toEqual([54, 49]);
    act(() => placeVisits?.[SECOND_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 }));
    expect(loadEntryNumberRewards()).toEqual([FIRST_REWARD, SECOND_REWARD]);
    expect(getNumbers?.()).toEqual([54, 49]);
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(getNumbers?.()).toEqual([54, 49, 55, 48]);
    expect(gridOptions.getCollectedNumbers).toBe(getNumbers);
  });

  test("lists every place row but passes a shared number to the dart once", () => {
    entryNumberRewardStore.setState({
      rewards: [
        FIRST_REWARD,
        {
          placeId: "smart-seoul:1786321258890:26_edition25_24",
          placeName: "을지로 골목",
          east: 55,
          north: 52,
        },
        {
          placeId: "smart-seoul:1786321258890:26_edition25_23",
          placeName: "서순라길",
          east: 55,
          north: 52,
        },
      ],
    });
    renderEntryExplorationPage();
    startExploration();
    expect(gridOptions.getCollectedNumbers?.()).toEqual([54, 49, 55, 52]);
    fireEvent.click(screen.getByRole("button", { name: "내 번호 열기, 6개 획득" }));
    expect(getNumberRowTexts()).toEqual([
      "해방촌신흥시장|54",
      "해방촌신흥시장|49",
      "을지로 골목|55",
      "을지로 골목|52",
      "서순라길|55",
      "서순라길|52",
    ]);
  });

  test("restores a reward saved before the panel closed without a toast after remounting", () => {
    const first = renderEntryExplorationPage();
    startExploration();
    act(() => placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 }));
    expect(loadEntryNumberRewards()).toEqual([FIRST_REWARD]);
    expect(gridOptions.getCollectedNumbers?.()).toEqual([]);
    first.unmount();

    entryNumberRewardStore.setState({ rewards: createEntryNumberRewardStore().getState().rewards });
    renderEntryExplorationPage();
    startExploration();
    expect(gridOptions.getCollectedNumbers?.()).toEqual([54, 49]);
    expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "내 번호 열기, 2개 획득" }));
    expect(getNumberRowTexts()).toEqual(["해방촌신흥시장|54", "해방촌신흥시장|49"]);
    act(() => placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 }));
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();
    expect(loadEntryNumberRewards()).toEqual([FIRST_REWARD]);
  });

  test("shows an empty number panel only after starting exploration", () => {
    renderEntryExplorationPage();
    expect(screen.queryByRole("button", { name: /내 번호 열기/ })).toBeNull();

    startExploration();
    fireEvent.click(screen.getByRole("button", { name: "내 번호 열기, 0개 획득" }));

    expect(screen.getByText("아직 획득한 번호가 없어요.")).toBeTruthy();
  });

  test("saves on first visit and shows the toast and place rows when the panel closes", () => {
    const { router } = renderEntryExplorationPage();
    startExploration();
    act(() => characterMovingChange?.(false));
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    expect(entryNumberRewardStore.getState().rewards).toEqual([FIRST_REWARD]);
    expect(loadEntryNumberRewards()).toEqual([FIRST_REWARD]);
    expect(screen.getByRole("button", { name: "내 번호 열기, 0개 획득" })).toBeTruthy();
    expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "닫기" }));

    const toastMessage = screen.getByText(TOAST_MESSAGE);
    expect(toastMessage.closest(".AppToast")?.getAttribute("data-status")).toBe("success");
    expect(screen.getByRole("button", { name: DART_TOAST_ACTION })).toBeTruthy();
    expect(screen.getByRole("button", { name: "내 번호 접기, 2개 획득" })).toBeTruthy();
    expect(getNumberRowTexts()).toEqual(["해방촌신흥시장|54", "해방촌신흥시장|49"]);
    expect(getSpeechText()).toContain(ENTRY_MESSAGES_KO.speech.firstNumber([54, 49]));
    expect(loadEntryNumberRewards()).toEqual([FIRST_REWARD]);
    expect(router.state.location.pathname).toBe("/");
  });

  test("toast action closes an open place panel and requests the dart view with one visited place", () => {
    renderEntryExplorationPage();
    startExploration();
    const dartViewControls = registerDartViewControls();
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(gridOptions.getCollectedNumbers?.()).toEqual([54, 49]);
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 30, z: 20 }, { x: 10, z: 20 });
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    expect(screen.getByRole("dialog", { name: "해방촌신흥시장" })).toBeTruthy();
    expect(dartViewControls.requestApproach).not.toHaveBeenCalled();
    trackMock.mockClear();

    fireEvent.click(screen.getByRole("button", { name: DART_TOAST_ACTION }));

    expect(trackMock).toHaveBeenCalledExactlyOnceWith({ name: "entry_number_reward_action" });
    expect(screen.queryByRole("dialog", { name: "해방촌신흥시장" })).toBeNull();
    expect(dartViewControls.requestApproach).toHaveBeenCalledOnce();
    expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();
    expect(screen.queryByRole("button", { name: DART_TOAST_ACTION })).toBeNull();
    expect(entryNumberRewardStore.getState().rewards).toEqual([FIRST_REWARD]);
  });

  test("toast action over another pending place adds its numbers without a second toast", () => {
    renderEntryExplorationPage();
    startExploration();
    const dartViewControls = registerDartViewControls();
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    act(() => {
      placeVisits?.[SECOND_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    expect(screen.getByRole("dialog", { name: "리움미술관" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: DART_TOAST_ACTION }));

    expect(screen.queryByRole("dialog", { name: "리움미술관" })).toBeNull();
    expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();
    expect(gridOptions.getCollectedNumbers?.()).toEqual([54, 49, 55, 48]);
    expect(dartViewControls.requestApproach).toHaveBeenCalledOnce();
  });

  test("revisiting a place rewarded in this session adds no number and shows no toast", () => {
    renderEntryExplorationPage();
    startExploration();
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    fireEvent.click(screen.getByRole("button", { name: DART_TOAST_ACTION }));
    expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();

    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 30, z: 20 }, { x: 10, z: 20 });
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    expect(screen.getByRole("dialog", { name: "해방촌신흥시장" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));

    expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();
    expect(screen.queryByRole("button", { name: DART_TOAST_ACTION })).toBeNull();
    expect(entryNumberRewardStore.getState().rewards).toEqual([FIRST_REWARD]);
    expect(loadEntryNumberRewards()).toEqual([FIRST_REWARD]);
    expect(screen.getByRole("button", { name: /2개 획득/ })).toBeTruthy();
  });

  test("collapses the automatically opened number panel when the character starts moving", () => {
    renderEntryExplorationPage();
    startExploration();
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.getByRole("button", { name: "내 번호 접기, 2개 획득" })).toBeTruthy();

    act(() => characterMovingChange?.(true));
    expect(screen.getByRole("button", { name: "내 번호 열기, 2개 획득" })).toBeTruthy();

    act(() => characterMovingChange?.(false));
    fireEvent.click(screen.getByRole("button", { name: "내 번호 열기, 2개 획득" }));
    act(() => characterMovingChange?.(true));
    expect(screen.getByRole("button", { name: "내 번호 접기, 2개 획득" })).toBeTruthy();
  });

  test("visiting hanok opens its panel but grants no reward and shows no toast", () => {
    renderEntryExplorationPage();
    startExploration();
    act(() => {
      placeVisits?.[ENTRY_HANOK_PLACE_ID].update({ x: 0, z: 0 }, { x: 0, z: 0 });
    });
    expect(screen.getByRole("dialog", { name: ENTRY_HANOK_PLACE.title })).toBeTruthy();
    expect(entryNumberRewardStore.getState().rewards).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.queryByRole("button", { name: DART_TOAST_ACTION })).toBeNull();
    act(() => {
      placeVisits?.[ENTRY_HANOK_PLACE_ID].update({ x: 10, z: 0 }, { x: 0, z: 0 });
      placeVisits?.[ENTRY_HANOK_PLACE_ID].update({ x: 0, z: 0 }, { x: 0, z: 0 });
    });
    expect(screen.getByRole("dialog", { name: ENTRY_HANOK_PLACE.title })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(entryNumberRewardStore.getState().rewards).toEqual([]);
    expect(loadEntryNumberRewards()).toEqual([]);
    expect(screen.getByRole("button", { name: "내 번호 열기, 0개 획득" })).toBeTruthy();
  });

  test.each(["waterfront", "store"])(
    "visiting %s sends an unrewarded visit event and closes without a number or toast",
    (placeId) => {
      renderEntryExplorationPage();
      startExploration();
      trackMock.mockClear();
      act(() => {
        placeVisits?.[placeId].update({ x: 0, z: 0 }, { x: 0, z: 0 });
      });
      expect(trackMock).toHaveBeenCalledExactlyOnceWith({
        name: "entry_place_visit",
        placeId,
        rewarded: false,
      });
      expect(screen.getByRole("dialog")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "닫기" }));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();
      expect(screen.queryByRole("button", { name: DART_TOAST_ACTION })).toBeNull();
      expect(entryNumberRewardStore.getState().rewards).toEqual([]);
      expect(loadEntryNumberRewards()).toEqual([]);
      expect(screen.getByRole("button", { name: "내 번호 열기, 0개 획득" })).toBeTruthy();
    }
  );

  test("revisiting a place restored from storage only opens its information card", () => {
    entryNumberRewardStore.setState({ rewards: [FIRST_REWARD] });
    renderEntryExplorationPage();
    startExploration();
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    expect(screen.getByRole("dialog", { name: "해방촌신흥시장" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();
    expect(screen.queryByRole("button", { name: DART_TOAST_ACTION })).toBeNull();
    expect(entryNumberRewardStore.getState().rewards).toEqual([FIRST_REWARD]);
  });

  test("keeps an expanded list unchanged on a new visit until the place panel closes", () => {
    entryNumberRewardStore.setState({ rewards: [FIRST_REWARD] });
    renderEntryExplorationPage();
    startExploration();
    fireEvent.click(screen.getByRole("button", { name: "내 번호 열기, 2개 획득" }));
    act(() => {
      placeVisits?.[SECOND_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    expect(loadEntryNumberRewards()).toEqual([FIRST_REWARD, SECOND_REWARD]);
    expect(screen.getByRole("list", { name: "획득한 숫자" }).textContent).toBe(
      "해방촌신흥시장|54해방촌신흥시장|49"
    );
    expect(screen.getByLabelText(/2개 획득/)).toBeTruthy();
    expect(screen.queryByText(TOAST_MESSAGE)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.getByText(TOAST_MESSAGE)).toBeTruthy();
    expect(screen.getByRole("button", { name: "내 번호 접기, 4개 획득" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "획득한 숫자" }).textContent).toBe(
      "해방촌신흥시장|54해방촌신흥시장|49리움미술관|55리움미술관|48"
    );
    expect(loadEntryNumberRewards()).toEqual([FIRST_REWARD, SECOND_REWARD]);
  });

  test("background dismissal shows the reward toast once, while revisits add nothing", () => {
    renderEntryExplorationPage();
    startExploration();
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 0, z: 0 }, { x: 0, z: 0 });
    });
    act(() => {
      expect(dismissPlaceFromBackground?.()).toBe(true);
      expect(dismissPlaceFromBackground?.()).toBe(false);
    });
    expect(screen.queryByRole("dialog", { name: "해방촌신흥시장" })).toBeNull();
    expect(screen.getByText(TOAST_MESSAGE)).toBeTruthy();
    expect(screen.getByRole("button", { name: "내 번호 접기, 2개 획득" })).toBeTruthy();
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 30, z: 0 }, { x: 0, z: 0 });
      placeVisits?.[FIRST_PLACE_ID].update({ x: 0, z: 0 }, { x: 0, z: 0 });
    });
    act(() => {
      expect(dismissPlaceFromBackground?.()).toBe(true);
    });
    expect(entryNumberRewardStore.getState().rewards).toEqual([FIRST_REWARD]);
    expect(screen.getByRole("button", { name: /2개 획득/ })).toBeTruthy();
  });

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    localStorage.setItem(ENTRY_GUIDE_SEEN_STORAGE_KEY, "1");
    entryNumberRewardStore.setState({ rewards: [] });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      arc: vi.fn(),
      beginPath: vi.fn(),
      fill: vi.fn(),
      fillRect: vi.fn(),
      lineWidth: 0,
      strokeRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localeStore.setState({ locale: DEFAULT_LOCALE });
    document.documentElement.removeAttribute("lang");
  });

  test("opens the first entry guide only on the first entry and closes it after its three steps", () => {
    const guideName = /장소를 확인해 보세요/;
    const numberStepName = /번호를 두 개 받아요/;
    const dartStepName = /자치구를 추첨해 보세요/;
    localStorage.removeItem(ENTRY_GUIDE_SEEN_STORAGE_KEY);
    renderEntryExplorationPage();
    expect(screen.queryByRole("dialog", { name: guideName })).toBeNull();

    startExploration();

    expect(screen.getByRole("dialog", { name: guideName })).toBeTruthy();
    expect(screen.queryByRole("dialog", { name: "번호 안내" })).toBeNull();
    expect(localStorage.getItem(ENTRY_GUIDE_SEEN_STORAGE_KEY)).toBe("1");
    expect(trackMock).toHaveBeenCalledWith({ name: "entry_guide_open", source: "first_entry" });

    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    expect(screen.queryByRole("dialog", { name: guideName })).toBeNull();
    expect(screen.getByRole("dialog", { name: numberStepName })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    expect(screen.queryByRole("dialog", { name: numberStepName })).toBeNull();
    expect(screen.getByRole("dialog", { name: dartStepName })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    expect(screen.queryByRole("dialog", { name: dartStepName })).toBeNull();
    // 열기 전 포커스가 없었고 내 번호 패널이 접혀 "!"도 없으니 내 번호 버튼으로 돌아간다.
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /^내 번호 열기/ }));
    cleanup();

    renderEntryExplorationPage();
    startExploration();
    expect(screen.queryByRole("dialog", { name: guideName })).toBeNull();
  });

  test("Haechi explains the first numbers once and not again for later rewards", () => {
    renderEntryExplorationPage();
    startExploration();
    act(() => characterMovingChange?.(false));
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(getSpeechText()).toContain(ENTRY_MESSAGES_KO.speech.firstNumber([54, 49]));

    act(() => characterMovingChange?.(true));
    expect(getSpeechText()).toBe("");
    act(() => characterMovingChange?.(false));
    act(() => {
      placeVisits?.[SECOND_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(getSpeechText()).toBe("");
  });

  test("keeps Haechi's intro line hidden while the first-entry guide is open", () => {
    const { next, confirm, pointerAction, stepText } = ENTRY_MESSAGES_KO.firstEntryGuide;
    localStorage.removeItem(ENTRY_GUIDE_SEEN_STORAGE_KEY);
    renderEntryExplorationPage();
    startExploration();
    act(() => characterMovingChange?.(false));

    expect(
      screen.getByRole("dialog", {
        name: stepText.moveTitle.replace("{pointerAction}", pointerAction.mouse),
      })
    ).toBeTruthy();
    expect(getSpeechText()).toBe("");

    fireEvent.click(screen.getByRole("button", { name: next }));
    fireEvent.click(screen.getByRole("button", { name: next }));
    expect(getSpeechText()).toBe("");
    fireEvent.click(screen.getByRole("button", { name: confirm }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(getSpeechText()).toContain(ENTRY_MESSAGES_KO.speech.intro);
  });

  test("opens the number guide from the ! button and records only its opening", () => {
    const firstNumberLine = ENTRY_MESSAGES_KO.speech.firstNumber([54, 49]);
    renderEntryExplorationPage();
    startExploration();
    act(() => characterMovingChange?.(false));
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(getSpeechText()).toContain(firstNumberLine);
    trackMock.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "번호 안내" }));

    expect(screen.getByRole("dialog", { name: "번호 안내" })).toBeTruthy();
    // "!" 팝업은 첫 진입 가이드가 아니라서 열린 동안에도 해치 대사를 숨기지 않는다.
    expect(getSpeechText()).toContain(firstNumberLine);
    expect(trackMock).toHaveBeenCalledExactlyOnceWith({
      name: "entry_guide_open",
      source: "number_button",
    });

    fireEvent.click(screen.getByRole("button", { name: "닫기" }));

    expect(screen.queryByRole("dialog", { name: "번호 안내" })).toBeNull();
    // entry_guide_close는 첫 진입 가이드(오버레이)만 남긴다.
    expect(trackMock).toHaveBeenCalledOnce();
    expect(getSpeechText()).toContain(firstNumberLine);
  });

  test("shows the exploration UI only after the scene reports the intro start", () => {
    renderEntryExplorationPage();
    expect(screen.queryByRole("button", { name: /내 번호 열기/ })).toBeNull();

    startExploration();

    expect(screen.getByRole("button", { name: /내 번호 열기/ })).toBeTruthy();
  });

  test("shows the tower panel on arrival and keeps manual dismissal until reentry", async () => {
    renderEntryExplorationPage();
    startExploration();
    expect(screen.queryByRole("dialog", { name: "리움미술관" })).toBeNull();
    const destination = { x: 10, z: 20 };
    act(() => {
      placeVisits?.[SECOND_PLACE_ID].update(destination, destination);
    });
    const panel = await screen.findByRole("dialog", { name: "리움미술관" });
    expect(panel.getAttribute("aria-modal")).not.toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "리움미술관" })).toBeNull());
    act(() => {
      placeVisits?.[SECOND_PLACE_ID].update(destination, destination);
    });
    expect(screen.queryByRole("dialog", { name: "리움미술관" })).toBeNull();
    act(() => {
      placeVisits?.[SECOND_PLACE_ID].update({ x: 20, z: 20 }, destination);
      placeVisits?.[SECOND_PLACE_ID].update(destination, destination);
    });
    expect(await screen.findByRole("dialog", { name: "리움미술관" })).toBeTruthy();
  });

  test("shows API place names, preserves dismissal, and switches to another place", async () => {
    renderEntryExplorationPage();
    startExploration();
    const hanok = { x: 10, z: 20 };
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update(hanok, hanok);
    });
    expect(await screen.findByRole("dialog", { name: "해방촌신흥시장" })).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update(hanok, hanok);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 30, z: 20 }, hanok);
      placeVisits?.[FIRST_PLACE_ID].update(hanok, hanok);
    });
    expect(await screen.findByRole("dialog", { name: "해방촌신흥시장" })).toBeTruthy();
    act(() => {
      placeVisits?.[SECOND_PLACE_ID].update({ x: 30, z: 20 }, { x: 30, z: 20 });
      placeVisits?.[FIRST_PLACE_ID].update({ x: 30, z: 20 }, hanok);
    });
    expect(await screen.findByRole("dialog", { name: "리움미술관" })).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  test("opens the hanok panel near the visible landmark area without requiring the exact center", async () => {
    renderEntryExplorationPage();
    startExploration();
    const hanok = { x: 10, z: 20 };

    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 13, z: 20 }, hanok);
    });

    expect(await screen.findByRole("dialog", { name: "해방촌신흥시장" })).toBeTruthy();
  });

  test("passes the collected number count and a recent dart block to the help panel", () => {
    const renderHelpPanel = vi.fn<NonNullable<EntryExplorationPageProps["renderHelpPanel"]>>(
      () => null
    );
    renderEntryExplorationPage({ renderHelpPanel });
    startExploration();
    expect(renderHelpPanel).toHaveBeenLastCalledWith({
      collectedNumberCount: 0,
      isDartBlockedRecently: false,
    });

    act(() => gridOptions.onDartEntryBlocked?.());
    expect(renderHelpPanel).toHaveBeenLastCalledWith({
      collectedNumberCount: 0,
      isDartBlockedRecently: true,
    });

    act(() => {
      placeVisits?.[FIRST_PLACE_ID].update({ x: 10, z: 20 }, { x: 10, z: 20 });
    });
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(renderHelpPanel).toHaveBeenLastCalledWith({
      collectedNumberCount: 2,
      isDartBlockedRecently: false,
    });
  });

  test("shows the help entry only after the intro starts and hides it in the dart and draw views", () => {
    const helpEntryName = "도움말 입구";
    renderEntryExplorationPage({ helpEntry: <button type="button">{helpEntryName}</button> });
    expect(screen.queryByRole("button", { name: helpEntryName })).toBeNull();

    startExploration();
    expect(screen.getByRole("button", { name: helpEntryName })).toBeTruthy();

    act(() => gridOptions.onDartViewActiveChange?.(true));
    expect(screen.queryByRole("button", { name: helpEntryName })).toBeNull();
    act(() => gridOptions.onDartViewActiveChange?.(false));
    expect(screen.getByRole("button", { name: helpEntryName })).toBeTruthy();

    act(() => gridOptions.onRouletteViewActiveChange?.(true));
    expect(screen.queryByRole("button", { name: helpEntryName })).toBeNull();
    act(() => gridOptions.onRouletteViewActiveChange?.(false));
    expect(screen.getByRole("button", { name: helpEntryName })).toBeTruthy();
  });

  test("opens the help panel from the number guide link and closes the guide", () => {
    const onHelpOpen = vi.fn();
    renderEntryExplorationPage({ onHelpOpen });
    startExploration();
    fireEvent.click(screen.getByRole("button", { name: "내 번호 열기, 0개 획득" }));
    fireEvent.click(screen.getByRole("button", { name: "번호 안내" }));

    fireEvent.click(screen.getByRole("button", { name: ENTRY_MESSAGES_KO.numberGuide.helpLink }));

    expect(onHelpOpen).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog", { name: "번호 안내" })).toBeNull();
  });

  test("hides the number guide help link in the dart view", () => {
    renderEntryExplorationPage({ onHelpOpen: vi.fn() });
    startExploration();
    act(() => gridOptions.onDartViewActiveChange?.(true));

    fireEvent.click(screen.getByRole("button", { name: "번호 안내" }));

    expect(screen.getByRole("dialog", { name: "번호 안내" })).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: ENTRY_MESSAGES_KO.numberGuide.helpLink })
    ).toBeNull();
  });

  test("shows the language switch on the start screen and hides it in the dart and draw views", () => {
    renderEntryExplorationPage();
    expect(screen.getByRole("group", { name: "언어" })).toBeTruthy();

    startExploration();
    act(() => gridOptions.onDartViewActiveChange?.(true));
    expect(screen.queryByRole("group", { name: "언어" })).toBeNull();
    act(() => gridOptions.onDartViewActiveChange?.(false));
    act(() => gridOptions.onRouletteViewActiveChange?.(true));
    expect(screen.queryByRole("group", { name: "언어" })).toBeNull();
    act(() => gridOptions.onRouletteViewActiveChange?.(false));
    expect(screen.getByRole("group", { name: "언어" })).toBeTruthy();
  });

  test("keeps the started intro, open number panel and collected numbers when switching to English", () => {
    entryNumberRewardStore.setState({ rewards: [FIRST_REWARD] });
    renderEntryExplorationPage();
    startExploration();
    const getNumbers = gridOptions.getCollectedNumbers;
    const controllerCreations = vi.mocked(createEntryExplorationSceneInteractionControllers).mock
      .calls.length;
    fireEvent.click(screen.getByRole("button", { name: "내 번호 열기, 2개 획득" }));

    fireEvent.click(screen.getByRole("button", { name: "English" }));

    // 장면의 상호작용(다트·뽑기)을 다시 만들지 않는다.
    expect(vi.mocked(createEntryExplorationSceneInteractionControllers).mock.calls).toHaveLength(
      controllerCreations
    );

    const EN = ENTRY_MESSAGES_EN;
    expect(document.documentElement.lang).toBe("en");
    expect(screen.getByLabelText(EN.page.sceneLabel)).toBeTruthy();
    expect(screen.getByRole("button", { name: EN.numbersPanel.toggle(true, 2) })).toBeTruthy();
    expect(getNumberRowTexts(EN.numbersPanel.listLabel)).toEqual([
      "해방촌신흥시장|54",
      "해방촌신흥시장|49",
    ]);
    expect(screen.getByRole("button", { name: EN.page.startPointButton })).toBeTruthy();
    expect(gridOptions.getCollectedNumbers).toBe(getNumbers);
    expect(getNumbers?.()).toEqual([54, 49]);
    expect(loadEntryNumberRewards()).toEqual([FIRST_REWARD]);

    act(() => gridOptions.onDartEntryBlocked?.());
    expect(screen.getByText(EN.toast.numberRequired)).toBeTruthy();
  });
});

function startExploration(): void {
  act(() => introStartHandler?.());
}

function getNumberRowTexts(listLabel = "획득한 숫자"): (string | null)[] {
  return within(screen.getByRole("list", { name: listLabel }))
    .getAllByRole("listitem")
    .map((row) => row.textContent);
}

function getSpeechText(): string {
  return (speechAnchor as CSS2DObject | undefined)?.element.textContent ?? "";
}

function registerDartViewControls() {
  const controls = {
    requestApproach: vi.fn(),
    startRoulette: vi.fn(),
    resetThrow: vi.fn(),
    setHitCell: vi.fn(),
    throwAtRandomCell: vi.fn(),
  };
  act(() => gridOptions.onDartViewControlsReady?.(controls));
  return controls;
}

type EntryHelpProps = Pick<
  EntryExplorationPageProps,
  "helpEntry" | "onHelpOpen" | "renderHelpPanel"
>;

function renderEntryExplorationPage(helpProps: EntryHelpProps = {}) {
  const router = createMemoryRouter([
    {
      element: (
        <EntryExplorationPage
          {...helpProps}
          places={ENTRY_TEST_PLACES}
          renderPlacePanel={({ open, onClose, placeId }) =>
            open && (
              <div
                role="dialog"
                aria-label={
                  placeId === ENTRY_HANOK_PLACE_ID
                    ? ENTRY_HANOK_PLACE.title
                    : ENTRY_TEST_PLACES.find((place) => place.id === placeId)?.name
                }
              >
                <button onClick={onClose}>닫기</button>
              </div>
            )
          }
        />
      ),
      path: "/",
    },
    {
      element: <div>district exploration route</div>,
      path: "/exploration/districts/:districtId",
    },
  ]);

  return {
    ...render(
      <AppToastProvider>
        <RouterProvider router={router} />
      </AppToastProvider>
    ),
    router,
  };
}
