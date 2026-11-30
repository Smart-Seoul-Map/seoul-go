import { cleanup, render, screen } from "@testing-library/react";
import { RouterProvider, createHashRouter, useParams, useSearchParams } from "react-router-dom";
import { afterEach, expect, test } from "vitest";
import type { ReactElement } from "react";

import {
  PATH,
  createDistrictExplorationPath,
  parseExplorationSpawnCenter,
} from "@shared/constants/path";

function SpawnCenterProbe(): ReactElement {
  const { districtId } = useParams();
  const [searchParams] = useSearchParams();
  return (
    <>
      <p data-testid="district-id">{districtId}</p>
      <p data-testid="spawn-center">{JSON.stringify(parseExplorationSpawnCenter(searchParams))}</p>
    </>
  );
}

let router: ReturnType<typeof createHashRouter> | null = null;

function renderHashRouter(hash: string): void {
  window.location.hash = hash;
  router = createHashRouter([{ path: PATH.DISTRICT_EXPLORATION, element: <SpawnCenterProbe /> }]);
  render(<RouterProvider router={router} />);
}

const originalHash = window.location.hash;
afterEach(() => {
  cleanup();
  router?.dispose();
  router = null;
  window.location.hash = originalHash;
});

test("parses the district and spawn center query inside a hash URL", async () => {
  renderHashRouter("#/exploration/districts/1?lat=37.56&lng=126.97");

  expect((await screen.findByTestId("district-id")).textContent).toBe("1");
  expect(JSON.parse(screen.getByTestId("spawn-center").textContent ?? "null")).toEqual({
    lat: 37.56,
    lng: 126.97,
  });
});

test("opens the same screen for an in-app district path in hash mode", async () => {
  const path = createDistrictExplorationPath(1, { lat: 37.56, lng: 126.97 });
  renderHashRouter(`#${path}`);

  expect((await screen.findByTestId("district-id")).textContent).toBe("1");
  expect(JSON.parse(screen.getByTestId("spawn-center").textContent ?? "null")).toEqual({
    lat: 37.56,
    lng: 126.97,
  });
});
