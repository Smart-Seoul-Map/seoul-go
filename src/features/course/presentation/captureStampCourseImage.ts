import { toBlob } from "html-to-image";

import { assetUrl } from "@shared/lib/asset/assetUrl";

import {
  PLACE_IMAGE_PROXY_ENABLED,
  STAMP_COURSE_IMAGE_FALLBACK_PATH,
} from "../config/stampCourseImageConfig";
import {
  getStampCourseImageDataUrl,
  getStampCourseImageDataUrlDirectly,
} from "../data/getStampCourseImage";

const STAMP_COURSE_IMAGE_PIXEL_RATIO = 2;

function cloneStampCourse(source: HTMLElement): HTMLElement {
  const clone = source.cloneNode(true) as HTMLElement;
  const originals = [source, ...source.querySelectorAll<HTMLElement>("*")];
  const copies = [clone, ...clone.querySelectorAll<HTMLElement>("*")];

  // Freeze the current layout, including inherited tokens, without touching the visible board.
  originals.forEach((element, index) => {
    const style = getComputedStyle(element);
    for (const property of Array.from(style)) {
      copies[index].style.setProperty(property, style.getPropertyValue(property));
    }
    copies[index].removeAttribute("id");
  });

  return clone;
}

type EmbeddedStampPhoto = {
  src: string;
  isFallback: boolean;
};

type StampPhotoHostCount = {
  embedded: number;
  fallback: number;
};

// Proxy mode keeps the original behavior: one failed photo fails the whole capture.
// Proxy-off mode (static deploy) fetches directly and swaps any failed photo for the fallback image.
function requestStampPhoto(imageUrl: string): Promise<EmbeddedStampPhoto> {
  if (PLACE_IMAGE_PROXY_ENABLED) {
    return getStampCourseImageDataUrl(imageUrl).then((src) => ({ src, isFallback: false }));
  }

  return getStampCourseImageDataUrlDirectly(imageUrl).then(
    (src) => ({ src, isFallback: false }),
    () => ({ src: assetUrl(STAMP_COURSE_IMAGE_FALLBACK_PATH), isFallback: true })
  );
}

function reportStampPhotoFallbacks(countByHost: Map<string, StampPhotoHostCount>): void {
  const hasFallback = Array.from(countByHost.values()).some(({ fallback }) => fallback > 0);
  if (!hasFallback) {
    return;
  }

  console.info(
    "Stamp course photos replaced with fallback image:",
    Object.fromEntries(countByHost)
  );
}

async function embedExternalStampPhotos(clone: HTMLElement): Promise<void> {
  const images = Array.from(clone.querySelectorAll("img"));
  const requests = new Map<string, Promise<EmbeddedStampPhoto>>();
  const countByHost = new Map<string, StampPhotoHostCount>();

  await Promise.all(
    images.map(async (image) => {
      const url = new URL(image.src, window.location.href);
      if (url.origin === window.location.origin || !["http:", "https:"].includes(url.protocol)) {
        return;
      }
      let request = requests.get(url.href);
      if (!request) {
        request = requestStampPhoto(url.href);
        requests.set(url.href, request);
      }
      image.removeAttribute("crossorigin");
      image.removeAttribute("srcset");
      const photo = await request;
      let isFallback = photo.isFallback;
      image.src = photo.src;
      try {
        await image.decode();
      } catch (error) {
        // Proxy mode keeps rejecting; proxy-off mode swaps an undecodable photo for the fallback once.
        if (PLACE_IMAGE_PROXY_ENABLED || isFallback) {
          throw error;
        }
        isFallback = true;
        image.src = assetUrl(STAMP_COURSE_IMAGE_FALLBACK_PATH);
        await image.decode();
      }
      const hostCount = countByHost.get(url.host) ?? { embedded: 0, fallback: 0 };
      if (isFallback) {
        hostCount.fallback += 1;
      } else {
        hostCount.embedded += 1;
      }
      countByHost.set(url.host, hostCount);
    })
  );

  reportStampPhotoFallbacks(countByHost);
}

export async function captureStampCourseImage(source: HTMLElement): Promise<Blob | null> {
  const clone = cloneStampCourse(source);
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  host.style.cssText = "position:fixed;left:-100000px;top:0;pointer-events:none;";
  host.appendChild(clone);

  try {
    await embedExternalStampPhotos(clone);
    document.body.appendChild(host);

    return await toBlob(clone, {
      pixelRatio: STAMP_COURSE_IMAGE_PIXEL_RATIO,
      skipFonts: true,
      includeQueryParams: true,
    });
  } finally {
    host.remove();
  }
}
