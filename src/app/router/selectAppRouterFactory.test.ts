import { createBrowserRouter, createHashRouter } from "react-router-dom";
import { expect, test } from "vitest";

import { HASH_ROUTER_MODE, selectAppRouterFactory } from "./selectAppRouterFactory";

test("uses the hash router only in hash mode", () => {
  expect(selectAppRouterFactory(HASH_ROUTER_MODE)).toBe(createHashRouter);
  expect(selectAppRouterFactory("hash")).toBe(createHashRouter);
});

test.each([undefined, "", "browser", "HASH", " hash"])(
  "keeps the browser router when the mode is %j",
  (mode) => {
    expect(selectAppRouterFactory(mode)).toBe(createBrowserRouter);
  }
);
