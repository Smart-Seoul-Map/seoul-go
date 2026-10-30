import { SEOUL_GRID_MAP_CONFIG } from "../config/seoulGridNumberConfig";
import { getSeoulGridCells, isSeoulGridCellValid, toSeoulGridCellKm } from "./seoulGridNumber";
import type { SeoulGridCell } from "./seoulGridNumber";

// 세로줄(column)은 동쪽 km, 가로줄(row)은 북쪽 km의 끝 두 자리가 줄 번호다.
export type SeoulGridNumberLine = {
  axis: keyof SeoulGridCell;
  index: number;
  number: number;
};

const NUMBER_MODULO = 100;

export function isSeoulGridCellOnNumberLine(
  cell: SeoulGridCell,
  numbers: readonly number[]
): boolean {
  const { eastKm, northKm } = toSeoulGridCellKm(cell);

  return numbers.some(
    (number) => eastKm % NUMBER_MODULO === number || northKm % NUMBER_MODULO === number
  );
}

export function isSeoulGridCellSelectable(
  cell: SeoulGridCell,
  numbers: readonly number[]
): boolean {
  return isSeoulGridCellValid(cell) && isSeoulGridCellOnNumberLine(cell, numbers);
}

export function getSeoulGridSelectableCells(numbers: readonly number[]): readonly SeoulGridCell[] {
  return getSeoulGridCells().filter((cell) => isSeoulGridCellSelectable(cell, numbers));
}

// 모은 번호가 연 줄 중 다트를 맞힐 칸이 하나라도 있는 줄만 돌려준다.
export function getSeoulGridNumberLines(
  numbers: readonly number[]
): readonly SeoulGridNumberLine[] {
  const { columns, rows } = SEOUL_GRID_MAP_CONFIG;
  const columnLines = Array.from({ length: columns }, (_, column) => ({
    axis: "column" as const,
    index: column,
    number: toSeoulGridCellKm({ column, row: 0 }).eastKm % NUMBER_MODULO,
  }));
  const rowLines = Array.from({ length: rows }, (_, row) => ({
    axis: "row" as const,
    index: row,
    number: toSeoulGridCellKm({ column: 0, row }).northKm % NUMBER_MODULO,
  }));

  return [...columnLines, ...rowLines].filter(
    (line) => numbers.includes(line.number) && hasValidCellOnLine(line)
  );
}

function hasValidCellOnLine({ axis, index }: SeoulGridNumberLine): boolean {
  return getSeoulGridCells().some((cell) => cell[axis] === index && isSeoulGridCellValid(cell));
}
