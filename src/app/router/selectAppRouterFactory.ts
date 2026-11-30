import { createBrowserRouter, createHashRouter } from "react-router-dom";

export const HASH_ROUTER_MODE = "hash";

export type AppRouterFactory = typeof createBrowserRouter | typeof createHashRouter;

/**
 * VITE_ROUTER_MODE 값으로 라우터 생성 함수를 고른다.
 * "hash"(서버 SPA fallback이 없는 정적 배포)일 때만 해시 라우터, 값이 없거나 그 외면 기존 브라우저 라우터.
 */
export function selectAppRouterFactory(mode: string | undefined): AppRouterFactory {
  return mode === HASH_ROUTER_MODE ? createHashRouter : createBrowserRouter;
}
