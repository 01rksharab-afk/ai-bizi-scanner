import { useCallback, useEffect, useRef, useState } from "react";

export interface CameraConfig {
  facingMode?: "user" | "environment";
  width?: number;
  height?: number;
  quality?: number;
  format?: "image/jpeg" | "image/png" | "image/webp";
}

export interface CameraError {
  type: "permission" | "not-supported" | "not-found" | "unknown" | "timeout";
  message: string;
}

export interface UseCameraReturn {
  isActive: boolean;
  isSupported: boolean | null;
  error: CameraError | null;
  isLoading: boolean;
  currentFacingMode: "user" | "environment";
  startCamera: () => Promise<boolean>;
  stopCamera: () => Promise<void>;
  capturePhoto: () => Promise<File | null>;
  switchCamera: (newFacingMode?: "user" | "environment") => Promise<boolean>;
  retry: () => Promise<boolean>;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
}

export function useCamera(config: CameraConfig = {}): UseCameraReturn {
  const {
    facingMode: initialFacing = "environment",
    width = 1280,
    height = 720,
    quality = 0.92,
    format = "image/jpeg",
  } = config;

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [isSupported, setIsSupported] = useState<boolean | null>(null);
  const [error, setError] = useState<CameraError | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentFacingMode, setCurrentFacingMode] = useState<
    "user" | "environment"
  >(initialFacing);

  useEffect(() => {
    setIsSupported(
      typeof navigator !== "undefined" &&
        !!navigator.mediaDevices &&
        typeof navigator.mediaDevices.getUserMedia === "function",
    );
  }, []);

  const stopCamera = useCallback(async () => {
    // F20: Guard against non-iterable getTracks before calling it
    if (
      streamRef.current &&
      typeof streamRef.current.getTracks === "function"
    ) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  }, []);

  const startCamera = useCallback(async (): Promise<boolean> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setIsSupported(false);
      return false;
    }
    setIsLoading(true);
    setError(null);
    try {
      // Stop any existing stream first
      if (
        streamRef.current &&
        typeof streamRef.current.getTracks === "function"
      ) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: currentFacingMode,
          width: { ideal: width },
          height: { ideal: height },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsActive(true);
      setIsLoading(false);
      return true;
    } catch (err) {
      setIsLoading(false);
      const domErr = err as DOMException;
      if (
        domErr.name === "NotAllowedError" ||
        domErr.name === "PermissionDeniedError"
      ) {
        setError({
          type: "permission",
          message:
            "Camera permission was denied. Please allow camera access in your browser settings.",
        });
      } else if (
        domErr.name === "NotFoundError" ||
        domErr.name === "DevicesNotFoundError"
      ) {
        setError({
          type: "not-found",
          message: "No camera device found on this device.",
        });
      } else if (domErr.name === "NotSupportedError") {
        setError({
          type: "not-supported",
          message: "Camera is not supported in this browser.",
        });
      } else {
        setError({
          type: "unknown",
          message: domErr.message || "An unknown camera error occurred.",
        });
      }
      return false;
    }
  }, [currentFacingMode, width, height]);

  const capturePhoto = useCallback(async (): Promise<File | null> => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !isActive) return null;

    canvas.width = video.videoWidth || width;
    canvas.height = video.videoHeight || height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          resolve(new File([blob], "card-scan.jpg", { type: format }));
        },
        format,
        quality,
      );
    });
  }, [isActive, width, height, format, quality]);

  const switchCamera = useCallback(
    async (newFacingMode?: "user" | "environment"): Promise<boolean> => {
      const next =
        newFacingMode ??
        (currentFacingMode === "user" ? "environment" : "user");
      setCurrentFacingMode(next);
      await stopCamera();
      return startCamera();
    },
    [currentFacingMode, stopCamera, startCamera],
  );

  const retry = useCallback(async (): Promise<boolean> => {
    setError(null);
    return startCamera();
  }, [startCamera]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // F20: Guard against non-iterable getTracks on cleanup
      if (
        streamRef.current &&
        typeof streamRef.current.getTracks === "function"
      ) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
      }
    };
  }, []);

  return {
    isActive,
    isSupported,
    error,
    isLoading,
    currentFacingMode,
    startCamera,
    stopCamera,
    capturePhoto,
    switchCamera,
    retry,
    videoRef: videoRef as React.RefObject<HTMLVideoElement>,
    canvasRef: canvasRef as React.RefObject<HTMLCanvasElement>,
  };
}
