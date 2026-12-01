import { expect, test } from "vitest";

import { isPlaceImageProxyEnabled } from "./stampCourseImageConfig";

test('VITE_PLACE_IMAGE_PROXY가 "off"일 때만 프록시를 끈다', () => {
  expect(isPlaceImageProxyEnabled("off")).toBe(false);
});

test.each([undefined, "", "on"])("값이 %j이면 프록시를 유지한다", (value) => {
  expect(isPlaceImageProxyEnabled(value)).toBe(true);
});
