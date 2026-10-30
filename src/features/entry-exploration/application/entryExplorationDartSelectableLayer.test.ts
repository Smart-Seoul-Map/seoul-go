import type { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { describe, expect, test } from "vitest";

import { toSeoulGridCell, toSeoulGridCellKm } from "../domain/seoulGridNumber";
import {
  createEntryExplorationDartSelectableLayer,
  type EntryExplorationDartSelectableLayer,
} from "./entryExplorationDartSelectableLayer";

// A wide map catches width and depth mix-ups in the label positions.
const MAP_SIZE = { width: 76, depth: 31 };

describe("entry exploration dart selectable layer line labels", () => {
  test("labels the column above the north edge and the row left of the west edge", () => {
    const layer = createEntryExplorationDartSelectableLayer({
      mapSize: MAP_SIZE,
      mapTexture: null,
    });

    layer.setNumbers([54]);

    const labels = getLineLabels(layer);
    const columnLabel = labels.find((label) => label.position.y > MAP_SIZE.depth / 2);
    const rowLabel = labels.find((label) => label.position.x < -MAP_SIZE.width / 2);

    expect(labels).toHaveLength(2);
    expect(columnLabel?.element.textContent).toBe("54");
    expect(rowLabel?.element.textContent).toBe("54");
    expect(toEastNumber(columnLabel!.position.x)).toBe(54);
    expect(toNorthNumber(rowLabel!.position.y)).toBe(54);
    labels.forEach((label) => {
      expect(label.element.className).toBe("EntryDartLineLabel");
      expect(label.element.getAttribute("aria-hidden")).toBe("true");
    });
    // The labels hang under the layer so they hide together with it.
    expect(layer.object.getObjectByName("entry-dart-line-labels")?.parent).toBe(layer.object);
    layer.dispose();
  });

  test("replaces the labels and removes their DOM when numbers change or the layer is disposed", () => {
    const layer = createEntryExplorationDartSelectableLayer({
      mapSize: MAP_SIZE,
      mapTexture: null,
    });
    // CSS2DRenderer appends label elements to its own container while rendering.
    const renderedLabels = document.createElement("div");
    const render = (): void => {
      getLineLabels(layer).forEach((label) => renderedLabels.append(label.element));
    };

    layer.setNumbers([54]);
    render();
    layer.setNumbers([49, 55]);

    expect(renderedLabels.childElementCount).toBe(0);
    expect(
      getLineLabels(layer)
        .map((label) => label.element.textContent)
        .sort()
    ).toEqual(["49", "49", "55", "55"]);

    render();
    layer.setNumbers([]);

    expect(getLineLabels(layer)).toHaveLength(0);
    expect(renderedLabels.childElementCount).toBe(0);

    layer.setNumbers([54]);
    render();
    layer.dispose();

    expect(getLineLabels(layer)).toHaveLength(0);
    expect(renderedLabels.childElementCount).toBe(0);
  });
});

function getLineLabels(layer: EntryExplorationDartSelectableLayer): CSS2DObject[] {
  return (layer.object.getObjectByName("entry-dart-line-labels")?.children ?? []) as CSS2DObject[];
}

function toEastNumber(x: number): number {
  return toSeoulGridCellKm(toSeoulGridCell({ u: x, v: 0 }, MAP_SIZE)).eastKm % 100;
}

function toNorthNumber(y: number): number {
  return toSeoulGridCellKm(toSeoulGridCell({ u: 0, v: y }, MAP_SIZE)).northKm % 100;
}
