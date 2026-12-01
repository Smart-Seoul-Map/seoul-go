import { describe, expect, test } from "vitest";

import { assetUrl } from "./assetUrl";

describe("assetUrl", () => {
  test.each([
    ["/", "images/seoul-characters/hachi.png", "/images/seoul-characters/hachi.png"],
    ["/", "/images/seoul-characters/hachi.png", "/images/seoul-characters/hachi.png"],
    ["/", "models/markers/100032.glb", "/models/markers/100032.glb"],
    ["/", "/models/markers/100032.glb", "/models/markers/100032.glb"],
    [
      "/sub/app/",
      "images/seoul-characters/hachi.png",
      "/sub/app/images/seoul-characters/hachi.png",
    ],
    [
      "/sub/app/",
      "/images/seoul-characters/hachi.png",
      "/sub/app/images/seoul-characters/hachi.png",
    ],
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
    expect(assetUrl("/images/seoul-characters/hachi.png")).toBe(
      "/images/seoul-characters/hachi.png"
    );
  });
});
