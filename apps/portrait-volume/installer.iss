[Setup]
AppId={{7C560054-B47E-48C3-A60F-F336D92703B9}
AppName=Founders Studio Portrait Volume
AppVersion=1.0.0
AppPublisher=Founders Studio
DefaultDirName={localappdata}\Programs\Founders Studio\Portrait Volume
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
DisableProgramGroupPage=yes
OutputDir=dist
OutputBaseFilename=Founders-Studio-Portrait-Volume-1.0.0-x64
Compression=lzma2/fast
SolidCompression=yes
UninstallDisplayIcon={app}\Portrait Volume.exe
CloseApplications=yes
WizardStyle=modern

[Files]
Source: "{#ElectronDir}\electron.exe"; DestDir: "{app}"; DestName: "Portrait Volume.exe"; Flags: ignoreversion
Source: "{#ElectronDir}\*"; Excludes: "electron.exe,resources\default_app.asar"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#EngineDir}\*"; DestDir: "{app}\resources\engine"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "package.json"; DestDir: "{app}\resources\app"
Source: "main.cjs"; DestDir: "{app}\resources\app"
Source: "preload.cjs"; DestDir: "{app}\resources\app"
Source: "index.html"; DestDir: "{app}\resources\app"
Source: "style.css"; DestDir: "{app}\resources\app"
Source: "editor.js"; DestDir: "{app}\resources\app"

[Icons]
Name: "{userprograms}\Founders Studio\Portrait Volume"; Filename: "{app}\Portrait Volume.exe"
