import { API_PROXY_PATH } from "@shared/constants/api";
import { kyClient } from "@shared/lib/http/kyClient";

import { STAMP_COURSE_IMAGE_REQUEST_TIMEOUT_MS } from "../config/stampCourseImageConfig";

function readImageBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read stamp image."));
    reader.readAsDataURL(blob);
  });
}

export async function getStampCourseImageDataUrl(imageUrl: string): Promise<string> {
  const response = await kyClient.get(
    `${API_PROXY_PATH.SMART_SEOUL_PLACE_IMAGE}?url=${encodeURIComponent(imageUrl)}`,
    { retry: 0, timeout: STAMP_COURSE_IMAGE_REQUEST_TIMEOUT_MS }
  );
  const contentType = response.headers.get("Content-Type") ?? "";

  if (!contentType.startsWith("image/")) {
    throw new Error("Stamp image response is not an image.");
  }

  const blob = new Blob([await response.arrayBuffer()], { type: contentType });

  return readImageBlobAsDataUrl(blob);
}

// Fetches the image from its own origin without /api/place-image. Rejects on CORS, network, timeout or non-image.
export async function getStampCourseImageDataUrlDirectly(imageUrl: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), STAMP_COURSE_IMAGE_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(imageUrl, { mode: "cors", signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Stamp image request failed with status ${response.status}.`);
    }

    const contentType = response.headers.get("Content-Type") ?? "";

    if (!contentType.startsWith("image/")) {
      throw new Error("Stamp image response is not an image.");
    }

    const blob = new Blob([await response.arrayBuffer()], { type: contentType });

    return await readImageBlobAsDataUrl(blob);
  } finally {
    clearTimeout(timeoutId);
  }
}
