// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";

import { onRequestGet } from "../functions/api/smart-seoul-map/[[path]]";

const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

function request(pathname: string) {
  return onRequestGet({
    request: new Request(`https://app.example${pathname}`),
  } as Parameters<typeof onRequestGet>[0]);
}

afterEach(() => vi.unstubAllGlobals());

test("proxies a tile path with the 20260825 map ID to map.seoul.go.kr", async () => {
  const fetchTile = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(png, { headers: { "Content-Type": "image/png" } }));
  vi.stubGlobal("fetch", fetchTile);

  const response = await request(
    "/api/smart-seoul-map/tms/dawul_kor_normal_3857_20260825/16/12345/54321.png"
  );

  expect(response.status).toBe(200);
  expect(fetchTile).toHaveBeenCalledWith(
    "https://map.seoul.go.kr/tms/dawul_kor_normal_3857_20260825/16/12345/54321.png",
    expect.objectContaining({ headers: expect.any(Object) })
  );
});

test.each([
  "/api/smart-seoul-map/tms/dawul_kor_normal_3857_20260526/16/12345/54321.png",
  "/api/smart-seoul-map/tms/dawul_kor_normal_3857_20260825/16/12345/54321.jpg",
  "/api/smart-seoul-map/tms/dawul_kor_normal_3857_20260825/../../secret.png",
])("rejects a tile path before any request: %s", async (pathname) => {
  const fetchTile = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchTile);

  expect((await request(pathname)).status).toBe(400);
  expect(fetchTile).not.toHaveBeenCalled();
});
