import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const fromRoot = (path) => resolve(fileURLToPath(new URL(".", import.meta.url)), path);

const SMART_SEOUL_TILE_PROXY_PATH = "/api/smart-seoul-map";
const SMART_SEOUL_PLACE_IMAGE_PROXY_PATH = "/api/place-image";
const SMART_SEOUL_TMS_TILE_BASE_PATH = "/tms";
const SMART_SEOUL_TILE_ACCEPT_HEADER =
  "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8";
const SMART_SEOUL_PLACE_IMAGE_FUNCTION_PATH = "/functions/api/place-image.ts";
const PLACE_IMAGE_UNPIPED_HEADERS = new Set(["content-encoding", "content-length"]);

const createSmartSeoulTileProxyPathRewriter = (mapId) => {
  const tilePathPattern = new RegExp(
    `^${SMART_SEOUL_TMS_TILE_BASE_PATH}/${mapId}/\\d+/\\d+/\\d+\\.png$`
  );

  return (path) => {
    const url = new URL(path, "http://localhost");
    const smartSeoulPath = url.pathname.slice(SMART_SEOUL_TILE_PROXY_PATH.length);

    if (tilePathPattern.test(smartSeoulPath)) {
      return smartSeoulPath;
    }

    return `${SMART_SEOUL_TMS_TILE_BASE_PATH}/invalid-smart-seoul-tile-request.png`;
  };
};

const smartSeoulPlaceImageProxy = () => ({
  name: "smart-seoul-place-image-proxy",
  configureServer(server) {
    server.middlewares.use(SMART_SEOUL_PLACE_IMAGE_PROXY_PATH, async (request, response) => {
      const requestUrl = new URL(request.originalUrl ?? request.url ?? "", "http://localhost");

      try {
        const { onRequestGet } = await server.ssrLoadModule(SMART_SEOUL_PLACE_IMAGE_FUNCTION_PATH);
        const imageResponse = await onRequestGet({
          env: {},
          request: new Request(requestUrl),
        });

        response.statusCode = imageResponse.status;
        imageResponse.headers.forEach((value, name) => {
          if (!PLACE_IMAGE_UNPIPED_HEADERS.has(name)) {
            response.setHeader(name, value);
          }
        });
        response.end(Buffer.from(await imageResponse.arrayBuffer()));
      } catch {
        response.statusCode = 502;
        response.end("Place image request failed.");
      }
    });
  },
});

export default defineConfig(({ mode }) => {
  const { VITE_BASE_PATH, VITE_SMART_SEOUL_TMS_MAP_ID } = loadEnv(mode, fromRoot("."), "VITE_");
  // Same default as src/shared/constants/api.ts and functions/api/smart-seoul-map.
  const smartSeoulTmsMapId = VITE_SMART_SEOUL_TMS_MAP_ID || "dawul_kor_normal_3857_20260825";

  return {
    base: VITE_BASE_PATH || "/",
    envPrefix: ["VITE_", "CF_PAGES_"],
    plugins: [react(), smartSeoulPlaceImageProxy()],
    resolve: {
      alias: {
        "@app": fromRoot("src/app"),
        "@features": fromRoot("src/features"),
        "@shared": fromRoot("src/shared"),
      },
    },
    build: {
      target: "es2022",
      assetsInlineLimit: 0,
    },
    server: {
      proxy: {
        [SMART_SEOUL_TILE_PROXY_PATH]: {
          target: "https://map.seoul.go.kr",
          changeOrigin: true,
          secure: true,
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => {
              proxyReq.setHeader("Accept", SMART_SEOUL_TILE_ACCEPT_HEADER);
            });
          },
          rewrite: createSmartSeoulTileProxyPathRewriter(smartSeoulTmsMapId),
        },
      },
    },
    test: {
      environment: "jsdom",
      include: ["src/**/*.{test,spec}.{ts,tsx}", "tests/**/*.test.ts"],
    },
  };
});
