import { describe, expect, test } from "vitest";

import { assetUrl } from "./assetUrl";

describe("assetUrl", () => {
  test.each([
    ["/", "models/places/bongeunsa.glb", "/models/places/bongeunsa.glb"],
    ["/", "/models/places/bongeunsa.glb", "/models/places/bongeunsa.glb"],
    ["/", "models/markers/100032.glb", "/models/markers/100032.glb"],
    ["/", "/models/markers/100032.glb", "/models/markers/100032.glb"],
    ["/sub/app/", "models/places/bongeunsa.glb", "/sub/app/models/places/bongeunsa.glb"],
    ["/sub/app/", "/models/places/bongeunsa.glb", "/sub/app/models/places/bongeunsa.glb"],
    ["/sub/app/", "models/markers/100032.glb", "/sub/app/models/markers/100032.glb"],
    ["/sub/app/", "/models/markers/100032.glb", "/sub/app/models/markers/100032.glb"],
  ])("joins base %s and path %s", (base, path, expected) => {
    expect(assetUrl(path, base)).toBe(expected);
  });

  test("adds a single separator when the base has no trailing slash", () => {
    expect(assetUrl("models/markers/100032.glb", "/sub/app")).toBe(
      "/sub/app/models/markers/100032.glb"
    );
    expect(assetUrl("/models/markers/100032.glb", "/sub/app")).toBe(
      "/sub/app/models/markers/100032.glb"
    );
  });

  test("uses the Vite base URL by default", () => {
    expect(import.meta.env.BASE_URL).toBe("/");
    expect(assetUrl("models/markers/100032.glb")).toBe("/models/markers/100032.glb");
    expect(assetUrl("/models/places/bongeunsa.glb")).toBe("/models/places/bongeunsa.glb");
  });
});
