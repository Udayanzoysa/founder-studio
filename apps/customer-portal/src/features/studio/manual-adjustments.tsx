"use client";

import { Check, Droplet, Focus, RotateCcw, SlidersHorizontal, Sun, type LucideIcon } from "lucide-react";
import { useId, useState } from "react";
import type { ManualAdjustmentKey, ManualAdjustments as AdjustmentValues } from "./api";
import styles from "./manual-adjustments.module.css";

type Slider = { key: ManualAdjustmentKey; label: string; min?: number };

const groups: { label: string; Icon: LucideIcon; sliders: Slider[] }[] = [
  { label: "Light", Icon: Sun, sliders: [
    { key: "exposure", label: "Exposure" },
    { key: "brilliance", label: "Brilliance" },
    { key: "highlights", label: "Highlights" },
    { key: "shadows", label: "Shadows" },
    { key: "contrast", label: "Contrast" },
    { key: "brightness", label: "Brightness" },
    { key: "blackPoint", label: "Black point" },
  ] },
  { label: "Color", Icon: Droplet, sliders: [
    { key: "saturation", label: "Saturation" },
    { key: "vibrance", label: "Vibrance" },
    { key: "warmth", label: "Warmth" },
    { key: "tint", label: "Tint" },
  ] },
  { label: "Detail", Icon: Focus, sliders: [
    { key: "sharpness", label: "Sharpness", min: 0 },
    { key: "definition", label: "Definition" },
    { key: "noiseReduction", label: "Noise reduction", min: 0 },
    { key: "vignette", label: "Vignette" },
  ] },
];

type Props = {
  values: AdjustmentValues;
  disabled: boolean;
  canReset: boolean;
  canApply: boolean;
  isRetry: boolean;
  status?: string;
  error?: string;
  onChange: (key: ManualAdjustmentKey, value: number) => void;
  onReset: () => void;
  onApply: () => void;
};

export function ManualAdjustments({ values, disabled, canReset, canApply, isRetry, status, error, onChange, onReset, onApply }: Props) {
  const [group, setGroup] = useState(groups[0]);
  const id = useId();

  return (
    <section className={styles.adjustments} aria-labelledby={`${id}-heading`}>
      <div className={styles.toolbar}>
        <h2 id={`${id}-heading`}><SlidersHorizontal aria-hidden="true" size={16} /> Adjust</h2>
        <div className={styles.groups} role="group" aria-label="Adjustment categories">
          {groups.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={group === option}
              aria-controls={`${id}-sliders`}
              onClick={() => setGroup(option)}
            >
              <option.Icon aria-hidden="true" size={15} />{option.label}
            </button>
          ))}
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.reset} disabled={!canReset || disabled} onClick={onReset}>
            <RotateCcw aria-hidden="true" size={14} /> Reset
          </button>
          <button type="button" className={styles.apply} disabled={!canApply || disabled} onClick={onApply}>
            <Check aria-hidden="true" size={15} /> {isRetry ? "Retry apply" : "Apply"}
          </button>
        </div>
      </div>
      <div id={`${id}-sliders`} className={styles.sliders} role="group" aria-label={`${group.label} adjustments`}>
        {group.sliders.map(({ key, label, min = -100 }) => {
          const value = values[key] ?? 0;
          return (
            <label key={key} className={styles.slider}>
              <span>{label}<span aria-hidden="true">{value > 0 && min < 0 ? `+${value}` : value}</span></span>
              <input type="range" value={value} min={min} max={100} step={1} disabled={disabled} onChange={(event) => onChange(key, event.currentTarget.valueAsNumber)} />
            </label>
          );
        })}
      </div>
      {status && <p className={styles.status} role="status">{status}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>
  );
}
