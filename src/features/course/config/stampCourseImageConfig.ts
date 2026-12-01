import hachiImage from "../../../assets/characters/hachi.png";

export const STAMP_COURSE_IMAGE_REQUEST_TIMEOUT_MS = 20000;
export const STAMP_COURSE_IMAGE_FALLBACK_URL = hachiImage;

const PLACE_IMAGE_PROXY_OFF = "off";

// Only an explicit "off" (static deploy without the proxy) skips /api/place-image; missing or other values keep the proxy.
export function isPlaceImageProxyEnabled(envValue: string | undefined): boolean {
  return envValue !== PLACE_IMAGE_PROXY_OFF;
}

export const PLACE_IMAGE_PROXY_ENABLED = isPlaceImageProxyEnabled(
  import.meta.env.VITE_PLACE_IMAGE_PROXY
);
