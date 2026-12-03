import { lazy, Suspense, type ReactElement } from "react";
import { Navigate, RouterProvider, type RouteObject } from "react-router-dom";

import { App } from "@app/App";
import { PATH } from "@shared/constants/path";

import { EntryExplorationRoute } from "./EntryExplorationRoute";
import { selectAppRouterFactory } from "./selectAppRouterFactory";

// 지도 화면(maplibre 포함)은 첫 화면인 인트로에서 쓰지 않으므로 따로 받는다.
const loadExplorationRoutes = () => import("./ExplorationRoutes");
const ExplorationRoute = lazy(() =>
  loadExplorationRoutes().then(({ ExplorationRoute }) => ({ default: ExplorationRoute }))
);
const DistrictExplorationRoute = lazy(() =>
  loadExplorationRoutes().then(({ DistrictExplorationRoute }) => ({
    default: DistrictExplorationRoute,
  }))
);

// 첫 화면을 다 받은 뒤 지도 화면 코드를 미리 받아 둬서 구 지도로 넘어갈 때 기다리지 않게 한다.
window.addEventListener("load", () => void loadExplorationRoutes().catch(() => {}), {
  once: true,
});

export const appRoutes: RouteObject[] = [
  {
    path: PATH.HOME,
    element: <App />,
    children: [
      {
        index: true,
        element: <EntryExplorationRoute />,
      },
      {
        path: PATH.DISTRICT_EXPLORATION,
        element: (
          <Suspense fallback={null}>
            <DistrictExplorationRoute />
          </Suspense>
        ),
      },
      {
        path: PATH.EXPLORATION,
        element: (
          <Suspense fallback={null}>
            <ExplorationRoute />
          </Suspense>
        ),
      },
      {
        path: "*",
        element: <Navigate to={PATH.HOME} replace />,
      },
    ],
  },
];

const createAppRouter = selectAppRouterFactory(import.meta.env.VITE_ROUTER_MODE);
const appRouter = createAppRouter(appRoutes);

export function AppRouter(): ReactElement {
  return <RouterProvider router={appRouter} />;
}
