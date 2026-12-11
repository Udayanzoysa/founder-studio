const { app, BrowserWindow, dialog, ipcMain, Menu, session } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");
const { pathToFileURL } = require("node:url");

const page = pathToFileURL(path.join(__dirname, "index.html")).href;
let window, current, sessionDir, processHandle;
let busy = false;
const imported = new Set();

function engine(args) {
  const exe = app.isPackaged ? path.join(process.resourcesPath, "engine", "volume-engine.exe") :
    process.env.FOUNDERS_VOLUME_ENGINE;
  if (!exe) throw new Error("Set FOUNDERS_VOLUME_ENGINE to the built local engine.");
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    processHandle = child;
    let output = "", error = "";
    child.stdout.on("data", bytes => { output = (output + bytes).slice(-8192); });
    child.stderr.on("data", bytes => { error = (error + bytes).slice(-4096); });
    child.once("error", reject);
    child.once("close", code => {
      if (processHandle === child) processHandle = null;
      if (code !== 0) return reject(new Error(error.trim().split(/\r?\n/).pop() || "The local engine stopped."));
      try { resolve(JSON.parse(output)); } catch { reject(new Error("Could not read the local engine result.")); }
    });
  });
}

function handle(name, action) {
  ipcMain.handle(name, async (event, ...args) => {
    if (!window || event.senderFrame !== window.webContents.mainFrame || event.senderFrame.url !== page)
      throw new Error("Unavailable window.");
    if (busy) return { error: "Please wait for the current operation." };
    busy = true;
    try { return await action(...args); }
    catch (err) { return { error: err.message || "Could not complete the operation." }; }
    finally { busy = false; }
  });
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, cb) => cb(false));
  sessionDir = await fs.mkdtemp(path.join(os.tmpdir(), "founders-volume-"));
  window = new BrowserWindow({ width: 1200, height: 800, minWidth: 770, minHeight: 540,
    backgroundColor: "#171b1c", title: "Portrait Volume | Founders Studio",
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), sandbox: true, contextIsolation: true, nodeIntegration: false } });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", event => event.preventDefault());
  handle("volume:open", async () => {
    const pick = await dialog.showOpenDialog(window, { title: "Open a portrait", properties: ["openFile"],
      filters: [{ name: "Photos", extensions: ["jpg", "jpeg", "png", "webp"] }] });
    if (pick.canceled) return null;
    const source = await fs.realpath(pick.filePaths[0]);
    if ((await fs.stat(source)).size > 128 * 1024 * 1024) throw new Error("Choose a photo under 128 MB.");
    const dir = await fs.mkdtemp(path.join(sessionDir, "photo-"));
    try {
      const snapshot = path.join(dir, "source");
      await fs.copyFile(source, snapshot);
      const info = await engine(["preview", snapshot, dir]);
      const previews = await Promise.all(["original.png", "effect.png"].map(async file =>
        "data:image/png;base64," + (await fs.readFile(path.join(dir, file))).toString("base64")));
      const previous = current;
      current = { source, snapshot, dir };
      imported.add(source.toLowerCase());
      if (previous) await fs.rm(previous.dir, { recursive: true, force: true }).catch(() => {});
      return { ...info, name: path.basename(source), original: previews[0], effect: previews[1] };
    } catch (err) { await fs.rm(dir, { recursive: true, force: true }); throw err; }
  });
  handle("volume:export", async strength => {
    if (!current || !Number.isInteger(strength) || strength < 0 || strength > 100) throw new Error("Choose a portrait and a valid strength.");
    const file = path.parse(current.source);
    const pick = await dialog.showSaveDialog(window, { title: "Export an edited copy",
      defaultPath: path.join(file.dir, file.name + "-volume.png"), filters: [{ name: "PNG image", extensions: ["png"] }] });
    if (pick.canceled) return null;
    const target = path.resolve(pick.filePath);
    if (path.extname(target).toLowerCase() !== ".png") throw new Error("Choose a PNG filename.");
    const canonical = await fs.realpath(target).catch(err => { if (err.code === "ENOENT") return target; throw err; });
    if (imported.has(canonical.toLowerCase())) throw new Error("Choose a new filename to keep your original.");
    await engine(["export", current.snapshot, target, "--strength", String(strength)]);
    return { name: path.basename(target) };
  });
  await window.loadURL(page);
});
app.on("window-all-closed", () => app.quit());
app.on("will-quit", () => {
  processHandle?.kill();
  if (sessionDir) {
    try { require("node:fs").rmSync(sessionDir, { recursive: true, force: true, maxRetries: 3 }); } catch {}
  }
});
