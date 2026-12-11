"use strict";
const el = id => document.getElementById(id);
const canvas = el("canvas"), ctx = canvas.getContext("2d");
const mixed = document.createElement("canvas"), mixCtx = mixed.getContext("2d");
const modes = Array.from(document.querySelectorAll("[data-mode]"));
let photo, busy = false, mode = "result", zoom = 1, panX = 0, panY = 0, drag;
let dirty = true, frame = 0;

function status(text, error = false) {
  el("status").textContent = text;
  el("status").classList.toggle("error", error);
}
function controls() {
  el("open").disabled = el("choose").disabled = busy;
  for (const control of [el("save"), el("strength"), el("reset"), el("fit"), el("plus"), el("minus"), el("split"), ...modes])
    control.disabled = busy || !photo;
}
function repaint() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function draw() {
  frame = 0;
  const w = canvas.clientWidth, h = canvas.clientHeight, dpi = devicePixelRatio;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpi) || canvas.height !== Math.round(h * dpi)) {
    canvas.width = Math.round(w * dpi); canvas.height = Math.round(h * dpi);
  }
  ctx.setTransform(dpi, 0, 0, dpi, 0, 0); ctx.clearRect(0, 0, w, h);
  if (!photo) return;
  if (dirty) {
    const a = photo.before.data, b = photo.after.data, out = photo.blend.data;
    const amount = Number(el("strength").value) / 100;
    for (let i = 0; i < out.length; i++) out[i] = a[i] + amount * (b[i] - a[i]);
    mixCtx.putImageData(photo.blend, 0, 0); dirty = false;
  }
  const scale = zoom * Math.min((w - 32) / mixed.width, (h - 64) / mixed.height);
  const dw = mixed.width * scale, dh = mixed.height * scale;
  panX = Math.max(-dw / 2, Math.min(dw / 2, panX)); panY = Math.max(-dh / 2, Math.min(dh / 2, panY));
  const x = (w - dw) / 2 + panX, y = (h - dh) / 2 + panY - 8;
  ctx.drawImage(mode === "original" ? photo.original : mixed, x, y, dw, dh);
  if (mode === "split") {
    const line = x + dw * Number(el("split").value) / 100;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, line - x, dh); ctx.clip();
    ctx.clearRect(x, y, dw, dh); ctx.drawImage(photo.original, x, y, dw, dh); ctx.restore();
    ctx.fillStyle = "#e2fff4"; ctx.fillRect(line - 1, y, 2, dh);
  }
}
function previewMode(value) {
  mode = value;
  for (const button of modes) button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  el("splitControls").hidden = mode !== "split";
  repaint();
}
async function loadImage(url) {
  const image = new Image(); image.src = url; await image.decode(); return image;
}
async function openPhoto() {
  if (busy) return;
  busy = true; controls(); status("Opening portrait…");
  try {
    const res = await window.volume.open();
    if (!res) { status("On-device processing"); return; }
    if (res.error) throw Error(res.error);
    const [original, effect] = await Promise.all([res.original, res.effect].map(loadImage));
    mixed.width = original.width; mixed.height = original.height;
    const read = img => {
      mixCtx.clearRect(0, 0, mixed.width, mixed.height); mixCtx.drawImage(img, 0, 0);
      return mixCtx.getImageData(0, 0, mixed.width, mixed.height);
    };
    photo = { original, before: read(original), after: read(effect), blend: mixCtx.createImageData(mixed.width, mixed.height) };
    zoom = 1; panX = panY = 0; dirty = true;
    el("strength").value = "50"; el("amount").textContent = "50%"; el("split").value = "50";
    el("empty").hidden = true; el("filename").textContent = res.name;
    el("info").textContent = res.width + " × " + res.height + " px · PNG";
    previewMode("result"); status(res.faces + (res.faces === 1 ? " face" : " faces") + " detected · On device");
  } catch (err) { status(err.message, true); }
  finally { busy = false; controls(); }
}
async function exportPhoto() {
  if (!photo || busy) return;
  busy = true; controls(); status("Rendering full resolution…");
  try {
    const result = await window.volume.export(Number(el("strength").value));
    if (result?.error) throw Error(result.error);
    status(result ? "Saved " + result.name : "Export cancelled");
  } catch (err) { status(err.message, true); }
  finally { busy = false; controls(); }
}
function updateStrength() { dirty = true; el("amount").textContent = el("strength").value + "%"; repaint(); }
el("open").onclick = el("choose").onclick = openPhoto;
el("save").onclick = exportPhoto; el("strength").oninput = updateStrength;
el("reset").onclick = () => { el("strength").value = "50"; updateStrength(); };
el("fit").onclick = () => { zoom = 1; panX = panY = 0; repaint(); };
el("minus").onclick = () => { zoom = Math.max(0.5, zoom / 1.4); repaint(); };
el("plus").onclick = () => { zoom = Math.min(8, zoom * 1.4); repaint(); };
for (const button of modes) button.onclick = () => previewMode(button.dataset.mode);
el("split").oninput = repaint;
canvas.onpointerdown = e => { if (photo) { canvas.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY]; } };
canvas.onpointermove = e => { if (drag) { panX += e.clientX - drag[0]; panY += e.clientY - drag[1]; drag = [e.clientX, e.clientY]; repaint(); } };
canvas.onlostpointercapture = () => { drag = undefined; };
document.addEventListener("keydown", e => {
  if (e.ctrlKey && e.key.toLowerCase() === "o") { e.preventDefault(); void openPhoto(); }
  if (e.ctrlKey && e.key.toLowerCase() === "s") { e.preventDefault(); void exportPhoto(); }
});
new ResizeObserver(repaint).observe(canvas);
