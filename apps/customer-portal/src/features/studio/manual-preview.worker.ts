import type { ManualAdjustments } from "./api";
import { renderManualAdjustments } from "./manual-adjustment-engine";

export type PreviewRequest =
  | { type: "source"; pixels: ArrayBuffer; width: number; height: number }
  | { type: "render"; revision: number; adjustments: ManualAdjustments };

export type PreviewResult = { revision: number; pixels: ArrayBuffer };

const context = self as unknown as {
  onmessage: ((event: MessageEvent<PreviewRequest>) => void) | null;
  postMessage: (message: PreviewResult, transfer: Transferable[]) => void;
};

let source: { pixels: Uint8ClampedArray; width: number; height: number } | undefined;

context.onmessage = ({ data }) => {
  if (data.type === "source") {
    source = { pixels: new Uint8ClampedArray(data.pixels), width: data.width, height: data.height };
    return;
  }
  if (!source) throw new Error("Manual preview source is missing.");

  const pixels = renderManualAdjustments(source.pixels, source.width, source.height, data.adjustments).buffer;
  context.postMessage({ revision: data.revision, pixels }, [pixels]);
};
