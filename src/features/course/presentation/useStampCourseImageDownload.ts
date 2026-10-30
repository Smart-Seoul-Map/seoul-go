import { useRef, useState, type RefObject } from "react";

import { useLocalizedMessages } from "@shared/lib/i18n/localizedMessages";
import { useAppToast } from "@shared/ui/toast";

import { COURSE_MESSAGES } from "../config/courseMessages";
import { createStampCourseImageFileName } from "../domain/stampCourseImageFileName";
import { captureStampCourseImage } from "./captureStampCourseImage";

type StampCourseImageDownload = {
  captureTargetRef: RefObject<HTMLDivElement | null>;
  canDownloadCourseImage: boolean;
  handleDownloadCourseImage: () => Promise<void>;
};

function downloadImageBlob(imageBlob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(imageBlob);
  const link = document.createElement("a");

  link.href = objectUrl;
  link.download = fileName;
  link.click();

  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}

export function useStampCourseImageDownload(): StampCourseImageDownload {
  const messages = useLocalizedMessages(COURSE_MESSAGES);
  const captureTargetRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const { showToast } = useAppToast();

  const handleDownloadCourseImage = async () => {
    const captureNode = captureTargetRef.current;

    if (!captureNode) {
      return;
    }

    setIsDownloading(true);

    const imageBlob = await captureStampCourseImage(captureNode).catch(() => null);

    setIsDownloading(false);

    if (!imageBlob) {
      showToast({ message: messages.toast.imageSaveFailed, status: "error" });

      return;
    }

    downloadImageBlob(imageBlob, createStampCourseImageFileName(new Date()));
    showToast({ message: messages.toast.imageSaved, status: "success" });
  };

  return {
    captureTargetRef,
    canDownloadCourseImage: !isDownloading,
    handleDownloadCourseImage,
  };
}
