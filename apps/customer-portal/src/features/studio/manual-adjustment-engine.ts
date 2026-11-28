import type { ManualAdjustments } from "./api";

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const byte = (value: number) => Math.round(255 * clamp(value));
const luma = (red: number, green: number, blue: number) => .2126 * red + .7152 * green + .0722 * blue;
const detailControls = new Set(["noiseReduction", "sharpness", "definition", "vignette"]);

function exposureCurve(exposure: number) {
  const gain = 2 ** (2 * exposure);
  return Float64Array.from({ length: 256 }, (_, level) => {
    const value = level / 255;
    if (!exposure) return value;
    const linear = value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    const exposed = clamp(gain * linear);
    return exposed <= .0031308 ? 12.92 * exposed : 1.055 * exposed ** (1 / 2.4) - .055;
  });
}

function adjustColor(pixels: Uint8ClampedArray, settings: ManualAdjustments) {
  const highlights = (settings.highlights ?? 0) / 100;
  const shadows = (settings.shadows ?? 0) / 100;
  const brilliance = (settings.brilliance ?? 0) / 100;
  const contrast = (settings.contrast ?? 0) / 100;
  const brightness = (settings.brightness ?? 0) / 100;
  const blackPoint = (settings.blackPoint ?? 0) / 100;
  const saturation = (settings.saturation ?? 0) / 100;
  const vibrance = (settings.vibrance ?? 0) / 100;
  const warmth = (settings.warmth ?? 0) / 100;
  const tint = (settings.tint ?? 0) / 100;
  const exposure = (settings.exposure ?? 0) / 100;
  if (!highlights && !shadows && !brilliance && !contrast && !brightness && !blackPoint
      && !saturation && !vibrance && !warmth && !tint && !exposure) return;

  const curve = exposureCurve(exposure);
  const redOffset = .14 * warmth + .06 * tint;
  const greenOffset = -.12 * tint;
  const blueOffset = -.14 * warmth + .06 * tint;

  for (let i = 0; i < pixels.length; i += 4) {
    const red = curve[pixels[i]];
    const green = curve[pixels[i + 1]];
    const blue = curve[pixels[i + 2]];
    const x = luma(red, green, blue);
    const inverse = 1 - x;
    const midpoint = 4 * x * inverse;
    const dark = inverse * inverse * inverse;
    const light = x * x * x;
    const blackDelta = blackPoint >= 0
      ? Math.max(0, (x - .2 * blackPoint) / (1 - .2 * blackPoint)) - x
      : -.18 * blackPoint * inverse * inverse;
    const tone = clamp(x + .19 * shadows * dark + .20 * highlights * light
      + brilliance * (.20 * dark - .15 * light + .15 * (x - .5) * midpoint)
      + .65 * contrast * (x - .5) + .20 * brightness * midpoint + blackDelta);
    let colorFactor = 1 + saturation;
    if (vibrance) {
      const chroma = Math.max(red, green, blue) - Math.min(red, green, blue);
      const skinWeight = 1 - .55 * clamp((red - green) * 12) * clamp((green - blue) * 12) * clamp((.5 - (red - blue)) * 4);
      colorFactor *= 1 + .85 * vibrance * (1 - chroma) * skinWeight;
    }

    pixels[i] = byte((red - x) * colorFactor + tone + redOffset * midpoint);
    pixels[i + 1] = byte((green - x) * colorFactor + tone + greenOffset * midpoint);
    pixels[i + 2] = byte((blue - x) * colorFactor + tone + blueOffset * midpoint);
  }
}

function blurAxis(source: Uint8ClampedArray, result: Uint8ClampedArray, lines: number, length: number, stride: number, lineStride: number, radius: number) {
  const diameter = 2 * radius + 1;
  for (let line = 0; line < lines; line++) {
    const start = line * lineStride;
    let red = 0;
    let green = 0;
    let blue = 0;

    for (let offset = -radius; offset <= radius; offset++) {
      const i = start + Math.min(length - 1, Math.max(0, offset)) * stride;
      red += source[i];
      green += source[i + 1];
      blue += source[i + 2];
    }

    for (let position = 0; position < length; position++) {
      const i = start + position * stride;
      result[i] = Math.round(red / diameter);
      result[i + 1] = Math.round(green / diameter);
      result[i + 2] = Math.round(blue / diameter);

      const remove = start + Math.max(0, position - radius) * stride;
      const add = start + Math.min(length - 1, position + radius + 1) * stride;
      red += source[add] - source[remove];
      green += source[add + 1] - source[remove + 1];
      blue += source[add + 2] - source[remove + 2];
    }
  }
}

function boxBlur(source: Uint8ClampedArray, width: number, height: number, radius: number) {
  const horizontal = new Uint8ClampedArray(source.length);
  const blurred = new Uint8ClampedArray(source.length);
  blurAxis(source, horizontal, height, width, 4, width * 4, radius);
  blurAxis(horizontal, blurred, width, height, width * 4, 4, radius);
  return blurred;
}

function adjustDetail(pixels: Uint8ClampedArray, width: number, height: number, settings: ManualAdjustments) {
  const noiseReduction = (settings.noiseReduction ?? 0) / 100;
  const sharpness = (settings.sharpness ?? 0) / 100;
  const definition = (settings.definition ?? 0) / 100;
  const vignette = (settings.vignette ?? 0) / 100;
  if (!noiseReduction && !sharpness && !definition && !vignette) return;

  const longSide = Math.max(width, height);
  const small = noiseReduction || sharpness ? boxBlur(pixels, width, height, Math.max(1, Math.round(longSide * .0014))) : null;
  const large = definition ? boxBlur(pixels, width, height, Math.max(1, Math.round(longSide * .009))) : null;

  for (let row = 0, i = 0; row < height; row++) {
    const dy = 2 * (row + .5) / height - 1;
    for (let column = 0; column < width; column++, i += 4) {
      const brightness = luma(pixels[i], pixels[i + 1], pixels[i + 2]) / 255;
      const blurBrightness = small ? luma(small[i], small[i + 1], small[i + 2]) / 255 : brightness;
      const denoiseWeight = noiseReduction * clamp(1 - 10 * Math.abs(brightness - blurBrightness));
      const definitionWeight = .65 * definition * 4 * brightness * (1 - brightness);
      const dx = 2 * (column + .5) / width - 1;
      const q = clamp((.5 * (dx * dx + dy * dy) - .16) / .84);
      const vignetteWeight = .45 * vignette * q * q * (3 - 2 * q);

      for (let channel = i; channel < i + 3; channel++) {
        const p = pixels[channel] / 255;
        const s = small ? small[channel] / 255 : p;
        const d = large ? large[channel] / 255 : p;
        const noisy = p + (s - p) * denoiseWeight;
        const detail = clamp(noisy + .8 * sharpness * (noisy - s) + definitionWeight * (p - d));
        const weighted = vignetteWeight >= 0 ? detail * (1 - vignetteWeight) : detail - vignetteWeight * (1 - detail);
        pixels[channel] = byte(weighted);
      }
    }
  }
}

export function renderManualAdjustments(source: Uint8ClampedArray, width: number, height: number, settings: ManualAdjustments) {
  const pixels = new Uint8ClampedArray(source);
  if (Object.entries(settings).some(([key, value]) => value && !detailControls.has(key))) {
    adjustColor(pixels, settings);
  }
  adjustDetail(pixels, width, height, settings);
  return pixels;
}
