"use client";

import { ChevronsLeftRight, Columns2, Scan, Square } from "lucide-react";
import { type CSSProperties, useState } from "react";
import type { StudioImage } from "./api";
import styles from "./studio.module.css";

export type CompareMode = "slider" | "side" | "original" | "result";

const modes = [
  { id: "slider", name: "Slider", Icon: ChevronsLeftRight },
  { id: "side", name: "Side by side", Icon: Columns2 },
  { id: "original", name: "Original", Icon: Square },
  { id: "result", name: "Result", Icon: Scan },
] as const;

export function CompareCanvas({
  original,
  output,
  mode,
  setMode,
}: {
  original: StudioImage;
  output: StudioImage | null;
  mode: CompareMode;
  setMode: (mode: CompareMode) => void;
}) {
  const [split, setSplit] = useState(50);
  const [broken, setBroken] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const sliderStyle = { "--split": `${split}%` } as CSSProperties;
  const aspect = { aspectRatio: `${original.width || 4} / ${original.height || 3}` };
  const status = broken ? "One of the previews could not load." : null;

  function photo(image: StudioImage, description: string, className?: string) {
    return (
      // Private media is served with the current portal session and cannot use Next image optimization.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={`${image.id}-${revision}`}
        src={image.previewUrl}
        alt={description}
        className={className}
        onError={() => setBroken(image.id)}
      />
    );
  }

  return (
    <div className={styles.compareRoot}>
      {status && <div role="alert" className={styles.previewError}>{status} <button type="button" onClick={() => { setBroken(null); setRevision((value) => value + 1); }}>Retry</button></div>}
      {output && mode === "side" ? (
        <div className={styles.sideBySide}>
          <figure>{photo(original, "Original photo")}<figcaption>Original</figcaption></figure>
          <figure>{photo(output, "Processed photo")}<figcaption>Result</figcaption></figure>
        </div>
      ) : output && mode === "slider" ? (
        <div className={styles.sliderStage} style={{ ...aspect, ...sliderStyle }}>
          {photo(output, "Processed photo", styles.sliderPhoto)}
          {photo(original, "Original photo", styles.sliderBefore)}
          <span className={styles.splitLabel}>Original</span><span className={styles.splitLabel}>Result</span>
          <div className={styles.splitLine} aria-hidden="true"><ChevronsLeftRight size={18} /></div>
          <input
            className={styles.splitInput}
            type="range"
            min="0"
            max="100"
            value={split}
            aria-label="Before and after divider"
            aria-valuetext={`${split}% original`}
            onChange={(event) => setSplit(Number(event.target.value))}
          />
        </div>
      ) : (
        <figure className={styles.singlePhoto}>
          {mode === "result" && output ? photo(output, "Processed photo") : photo(original, "Original photo")}
        </figure>
      )}
      {output && (
        <div className={styles.compareModes} aria-label="Comparison view">
          {modes.map(({ id, name, Icon }) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>
              <Icon size={15} aria-hidden="true" />{name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
