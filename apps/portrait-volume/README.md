# Founders Studio Portrait Volume for Windows

Open a still JPEG, PNG or WebP, adjust Strength, compare Original, Split and Result, then export a full-resolution PNG copy. The preview scales to 960 pixels on the longest edge. Export runs the shared Founders Studio v4 engine on the original resolution. Photos up to 24 MP and 128 MB are supported. The x64 installer includes Electron, the image engine and the YuNet face detector. Processing works offline.

## Build the installer

1. Check out the matching founder-api source. In its Windows Python environment install the packages in `requirements.txt` and `pyinstaller==6.22.3`. Run `desktop/portrait_volume/build.ps1 -Python .venv/Scripts/python.exe -BuildDir C:/build/portrait-volume` from the API checkout.
2. Install Electron 45.7.0 for Windows x64 and the Inno Setup compiler. In this folder run `./build-windows.ps1 -ElectronDir ./node_modules/electron/dist -EngineDir C:/build/portrait-volume/engine-dist/volume-engine -Compiler 'C:/Program Files/Inno Setup 7/ISCC.exe'`. Use the actual compiler path on your PC.
3. Open the installer under `dist/`. Windows installs the app for the current user and creates a Start menu shortcut and uninstall entry.

For development set `FOUNDERS_VOLUME_ENGINE` to the built engine executable and run `electron .` here. The packaged app always uses its own engine.
