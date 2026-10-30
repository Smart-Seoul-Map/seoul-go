import { describe, expect, test } from "vitest";

import { SEOUL_GRID_MAP_CONFIG } from "../config/seoulGridNumberConfig";
import { isSeoulGridCellValid, toSeoulGridCellKm } from "./seoulGridNumber";
import {
  getSeoulGridNumberLines,
  getSeoulGridSelectableCells,
  isSeoulGridCellOnNumberLine,
  isSeoulGridCellSelectable,
} from "./seoulGridNumberLines";

const { rows } = SEOUL_GRID_MAP_CONFIG;

describe("seoul grid number lines", () => {
  test("selects nothing without numbers", () => {
    expect(getSeoulGridSelectableCells([])).toEqual([]);
  });

  test("selects only the column and row of a single number", () => {
    const cells = getSeoulGridSelectableCells([52]);

    expect(cells.length).toBeGreaterThan(0);
    expect(
      cells.every((cell) => {
        const { eastKm, northKm } = toSeoulGridCellKm(cell);

        return eastKm % 100 === 52 || northKm % 100 === 52;
      })
    ).toBe(true);
    expect(cells.every(isSeoulGridCellValid)).toBe(true);
  });

  test("unions the lines of several numbers", () => {
    const first = getSeoulGridSelectableCells([52]);
    const second = getSeoulGridSelectableCells([53]);
    const both = getSeoulGridSelectableCells([52, 53]);

    expect(both.length).toBe(new Set([...first, ...second].map(toKey)).size);
  });

  test("leaves only vertical lines for numbers with no north row", () => {
    const northKmMax = SEOUL_GRID_MAP_CONFIG.originKm.y + rows - 1;
    const number = northKmMax % 100;
    const cells = getSeoulGridSelectableCells([number + 1]);

    expect(cells.length).toBeGreaterThan(0);
    expect(cells.every((cell) => toSeoulGridCellKm(cell).eastKm % 100 === number + 1)).toBe(true);
  });

  test("rejects cells outside seoul even on a number line", () => {
    const cell = { column: 0, row: 0 };
    const { eastKm } = toSeoulGridCellKm(cell);

    expect(isSeoulGridCellOnNumberLine(cell, [eastKm % 100])).toBe(true);
    expect(isSeoulGridCellSelectable(cell, [eastKm % 100])).toBe(false);
  });

  test("returns no number lines without numbers", () => {
    expect(getSeoulGridNumberLines([])).toEqual([]);
  });

  test("names the column by its east number and the row by its north number", () => {
    const lines = getSeoulGridNumberLines([54]);

    expect(lines.map(({ axis, number }) => [axis, number])).toEqual([
      ["column", 54],
      ["row", 54],
    ]);
    lines.forEach(({ axis, index, number }) => {
      const cells = getSeoulGridSelectableCells([number]).filter((cell) => cell[axis] === index);

      expect(cells.length).toBeGreaterThan(0);
      cells.forEach((cell) => {
        const { eastKm, northKm } = toSeoulGridCellKm(cell);

        expect((axis === "column" ? eastKm : northKm) % 100).toBe(number);
      });
    });
  });

  test("returns exactly the lines that hold the selectable cells", () => {
    const numbers = [36, 49, 54];
    const lines = getSeoulGridNumberLines(numbers);
    const cells = getSeoulGridSelectableCells(numbers);

    expect(cells.every((cell) => lines.some((line) => cell[line.axis] === line.index))).toBe(true);
    expect(lines.every((line) => cells.some((cell) => cell[line.axis] === line.index))).toBe(true);
  });

  test("skips number lines without any cell inside seoul", () => {
    // The grid's west (35) and east (72) edge columns and south (36) edge row hold no seoul cell.
    expect(getSeoulGridNumberLines([35, 72])).toEqual([]);
    expect(getSeoulGridNumberLines([36])).toEqual([{ axis: "column", index: 1, number: 36 }]);
  });
});

function toKey({ column, row }: { column: number; row: number }): string {
  return `${column}:${row}`;
}
