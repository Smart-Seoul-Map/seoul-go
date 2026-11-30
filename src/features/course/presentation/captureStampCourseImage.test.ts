import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const { toBlobMock } = vi.hoisted(() => ({ toBlobMock: vi.fn() }));

vi.mock("html-to-image", () => ({ toBlob: toBlobMock }));

const PHOTO_A = "https://img.daum-kg.net/a.png";
const PHOTO_B = "https://culture.seoul.go.kr/b.jpg";
const SAME_ORIGIN_PHOTO = "/images/local.png";
const HACHI_SRC = /\/images\/seoul-characters\/hachi\.png$/;
const PNG_BYTES = new Uint8Array([137, 80, 78, 71]);
const PNG_DATA_URL = "data:image/png;base64,iVBORw==";

const originalDecode = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "decode");

async function loadCapture(proxy: string | undefined) {
  if (proxy !== undefined) {
    vi.stubEnv("VITE_PLACE_IMAGE_PROXY", proxy);
  }
  vi.resetModules();
  const { captureStampCourseImage } = await import("./captureStampCourseImage");
  const { kyClient } = await import("@shared/lib/http/kyClient");
  return { captureStampCourseImage, kyClient };
}

function createBoard(srcs: string[]): HTMLElement {
  const board = document.createElement("div");
  for (const src of srcs) {
    const image = document.createElement("img");
    image.setAttribute("src", src);
    board.appendChild(image);
  }
  return board;
}

function imageResponse(): Response {
  return new Response(PNG_BYTES, { headers: { "Content-Type": "image/png" } });
}

function capturedSrcs(): string[] {
  const clone = toBlobMock.mock.calls[0][0] as HTMLElement;
  return Array.from(clone.querySelectorAll("img")).map((image) => image.src);
}

function rejectDecodeWhen(shouldReject: (src: string) => boolean): void {
  Object.defineProperty(HTMLImageElement.prototype, "decode", {
    configurable: true,
    value: vi.fn(function (this: HTMLImageElement) {
      return shouldReject(this.src)
        ? Promise.reject(new DOMException("decode failed", "EncodingError"))
        : Promise.resolve();
    }),
  });
}

function requestedUrls(fetchMock: ReturnType<typeof vi.fn>): string[] {
  return fetchMock.mock.calls.map(([input]) => String(input));
}

beforeEach(() => {
  Object.defineProperty(HTMLImageElement.prototype, "decode", {
    configurable: true,
    value: vi.fn().mockResolvedValue(undefined),
  });
  toBlobMock.mockReset();
  toBlobMock.mockResolvedValue(new Blob(["stamp"], { type: "image/png" }));
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (originalDecode) {
    Object.defineProperty(HTMLImageElement.prototype, "decode", originalDecode);
  } else {
    Reflect.deleteProperty(HTMLImageElement.prototype, "decode");
  }
});

describe("프록시 끔 모드", () => {
  test("CORS 실패 사진은 hachi.png로, 성공 사진은 data URL로 바꾸고 저장은 성공한다", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) =>
      String(input) === PHOTO_A
        ? Promise.reject(new TypeError("Failed to fetch"))
        : Promise.resolve(imageResponse())
    );
    vi.stubGlobal("fetch", fetchMock);
    const { captureStampCourseImage } = await loadCapture("off");
    const board = createBoard([PHOTO_A, PHOTO_B]);

    const blob = await captureStampCourseImage(board);

    expect(blob).toBeInstanceOf(Blob);
    expect(toBlobMock).toHaveBeenCalledTimes(1);
    const [fallback, embedded] = capturedSrcs();
    expect(fallback).toMatch(HACHI_SRC);
    expect(embedded).toBe(PNG_DATA_URL);
    expect(fetchMock).toHaveBeenCalledWith(PHOTO_B, expect.objectContaining({ mode: "cors" }));
    expect(board.querySelector("img")?.getAttribute("src")).toBe(PHOTO_A);
    expect(console.info).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        "img.daum-kg.net": { embedded: 0, fallback: 1 },
        "culture.seoul.go.kr": { embedded: 1, fallback: 0 },
      })
    );
  });

  test("이미지가 아닌 응답은 hachi.png로 대체하고 저장은 성공한다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(new Response("<html></html>", { headers: { "Content-Type": "text/html" } }))
      )
    );
    const { captureStampCourseImage } = await loadCapture("off");

    const blob = await captureStampCourseImage(createBoard([PHOTO_A]));

    expect(blob).toBeInstanceOf(Blob);
    expect(capturedSrcs()[0]).toMatch(HACHI_SRC);
  });

  test("실패 상태 코드(!ok)는 hachi.png로 대체하고 저장은 성공한다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(PNG_BYTES, { status: 404, headers: { "Content-Type": "image/png" } })
        )
      )
    );
    const { captureStampCourseImage } = await loadCapture("off");

    const blob = await captureStampCourseImage(createBoard([PHOTO_A]));

    expect(blob).toBeInstanceOf(Blob);
    expect(capturedSrcs()[0]).toMatch(HACHI_SRC);
  });

  test("20초 안에 응답이 없으면 요청을 끊고 hachi.png로 대체한다", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError"))
          );
        })
    );
    vi.stubGlobal("fetch", fetchMock);
    const { captureStampCourseImage } = await loadCapture("off");

    const capture = captureStampCourseImage(createBoard([PHOTO_A]));
    await vi.advanceTimersByTimeAsync(19999);
    expect(toBlobMock).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);

    expect(await capture).toBeInstanceOf(Blob);
    expect(capturedSrcs()[0]).toMatch(HACHI_SRC);
  });

  test("직접 받은 data URL의 decode가 실패하면 hachi.png로 대체하고 저장은 성공한다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(imageResponse()))
    );
    rejectDecodeWhen((src) => src.startsWith("data:"));
    const { captureStampCourseImage } = await loadCapture("off");

    const blob = await captureStampCourseImage(createBoard([PHOTO_A]));

    expect(blob).toBeInstanceOf(Blob);
    expect(capturedSrcs()[0]).toMatch(HACHI_SRC);
    expect(console.info).toHaveBeenCalledWith(expect.any(String), {
      "img.daum-kg.net": { embedded: 0, fallback: 1 },
    });
  });

  test("hachi.png decode까지 실패하면 저장이 실패한다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(imageResponse()))
    );
    rejectDecodeWhen(() => true);
    const { captureStampCourseImage } = await loadCapture("off");

    await expect(captureStampCourseImage(createBoard([PHOTO_A]))).rejects.toThrow("decode failed");
    expect(toBlobMock).not.toHaveBeenCalled();
  });

  test("/api/place-image를 한 번도 요청하지 않는다", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) =>
      String(input) === PHOTO_A
        ? Promise.reject(new TypeError("Failed to fetch"))
        : Promise.resolve(imageResponse())
    );
    vi.stubGlobal("fetch", fetchMock);
    const { captureStampCourseImage, kyClient } = await loadCapture("off");
    const kyGet = vi.spyOn(kyClient, "get");

    await captureStampCourseImage(createBoard([PHOTO_A, PHOTO_B, PHOTO_A, SAME_ORIGIN_PHOTO]));

    expect(kyGet).not.toHaveBeenCalled();
    const urls = requestedUrls(fetchMock);
    expect(urls.some((url) => url.includes("/api/place-image"))).toBe(false);
    expect(urls.sort()).toEqual([PHOTO_B, PHOTO_A].sort());
  });
});

describe("프록시(dev·Cloudflare) 모드", () => {
  test.each([undefined, "on"])(
    "VITE_PLACE_IMAGE_PROXY=%j이면 /api/place-image로 받은 data URL을 넣는다",
    async (proxy) => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const { captureStampCourseImage, kyClient } = await loadCapture(proxy);
      const kyGet = vi
        .spyOn(kyClient, "get")
        .mockReturnValue(Promise.resolve(imageResponse()) as ReturnType<typeof kyClient.get>);

      const blob = await captureStampCourseImage(createBoard([PHOTO_A]));

      expect(blob).toBeInstanceOf(Blob);
      expect(kyGet).toHaveBeenCalledWith(
        `/api/place-image?url=${encodeURIComponent(PHOTO_A)}`,
        expect.objectContaining({ retry: 0 })
      );
      expect(fetchMock).not.toHaveBeenCalledWith(PHOTO_A, expect.anything());
      expect(capturedSrcs()[0]).toBe(PNG_DATA_URL);
    }
  );

  test("프록시가 실패하면 대체하지 않고 저장 전체가 실패한다", async () => {
    const { captureStampCourseImage, kyClient } = await loadCapture("on");
    vi.spyOn(kyClient, "get").mockRejectedValue(new Error("proxy failed"));

    await expect(captureStampCourseImage(createBoard([PHOTO_A]))).rejects.toThrow("proxy failed");
    expect(toBlobMock).not.toHaveBeenCalled();
    expect(console.info).not.toHaveBeenCalled();
  });

  test("프록시로 받은 사진의 decode가 실패하면 대체하지 않고 저장 전체가 실패한다", async () => {
    const { captureStampCourseImage, kyClient } = await loadCapture("on");
    vi.spyOn(kyClient, "get").mockReturnValue(
      Promise.resolve(imageResponse()) as ReturnType<typeof kyClient.get>
    );
    rejectDecodeWhen((src) => src.startsWith("data:"));

    await expect(captureStampCourseImage(createBoard([PHOTO_A]))).rejects.toThrow("decode failed");
    expect(toBlobMock).not.toHaveBeenCalled();
    expect(HTMLImageElement.prototype.decode).toHaveBeenCalledTimes(1);
  });
});
