"use client";

import { useEffect, useRef, useState } from "react";
import type { ManualAdjustments, StudioImage } from "./api";
import type { PreviewRequest, PreviewResult } from "./manual-preview.worker";
import styles from "./manual-preview.module.css";

const previewSide = 960;

function createRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement, onError: () => void) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is unavailable.");

  const scale = Math.min(1, previewSide / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.width = width;
  canvas.height = height;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data.buffer;

  const worker = new Worker(new URL("./manual-preview.worker.ts", import.meta.url), { type: "module" });
  const source: PreviewRequest = { type: "source", pixels, width, height };
  worker.postMessage(source, [pixels]);

  let frame: number | null = null;
  let busy = false;
  let revision = 0;
  let displayedRevision = 0;
  let pending: Extract<PreviewRequest, { type: "render" }> | undefined;

  function schedule() {
    if (busy || frame !== null || !pending) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      if (!pending) return;
      busy = true;
      worker.postMessage(pending);
      pending = undefined;
    });
  }

  worker.onmessage = ({ data }: MessageEvent<PreviewResult>) => {
    busy = false;
    if (data.revision > displayedRevision) {
      displayedRevision = data.revision;
      const rendered = new ImageData(new Uint8ClampedArray(data.pixels), width, height);
      context.putImageData(rendered, 0, 0);
    }
    schedule();
  };
  worker.onerror = onError;
  worker.onmessageerror = onError;

  return {
    change(adjustments: ManualAdjustments) {
      pending = { type: "render", revision: ++revision, adjustments };
      schedule();
    },
    dispose() {
      if (frame !== null) cancelAnimationFrame(frame);
      worker.terminate();
    },
  };
}

type PreviewProps = { source: StudioImage; adjustments: ManualAdjustments };

export function ManualPreview(props: PreviewProps) {
  return <SourcePreview key={props.source.previewUrl} {...props} />;
}

function SourcePreview({ source, adjustments }: PreviewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createRenderer> | null>(null);
  const currentAdjustments = useRef(adjustments);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    currentAdjustments.current = adjustments;
    renderer.current?.change(adjustments);
  }, [adjustments]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const photo = new Image();
    const fail = () => {
      renderer.current?.dispose();
      renderer.current = null;
      setStatus("error");
    };
    photo.onload = () => {
      try {
        renderer.current = createRenderer(element, photo, fail);
        renderer.current.change(currentAdjustments.current);
        setStatus("ready");
      } catch {
        fail();
      }
    };
    photo.onerror = fail;
    try {
      const url = new URL(source.previewUrl, window.location.origin);
      if (url.origin !== window.location.origin) throw new Error("Preview must be same-origin.");
      photo.src = url.href;
    } catch {
      fail();
    }

    return () => {
      photo.onload = null;
      photo.onerror = null;
      photo.removeAttribute("src");
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [source.previewUrl, attempt]);

  return (
    <div className={styles.preview}>
      {status === "loading" && <span role="status">Preparing preview…</span>}
      {status === "error" && <span role="alert">Couldn’t show the preview. <button className={styles.retry} type="button" onClick={() => {
        setStatus("loading");
        setAttempt((previous) => previous + 1);
      }}>Retry</button></span>}
      <canvas ref={canvas} hidden={status !== "ready"} className={styles.canvas} role="img" aria-label="Manual adjustment preview" />
    </div>
  );
}
