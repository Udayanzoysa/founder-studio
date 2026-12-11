param([Parameter(Mandatory)][string]$ElectronDir, [Parameter(Mandatory)][string]$EngineDir, [Parameter(Mandatory)][string]$Compiler)
$ErrorActionPreference = 'Stop'
$ElectronDir = (Resolve-Path -LiteralPath $ElectronDir).Path
$EngineDir = (Resolve-Path -LiteralPath $EngineDir).Path
if (!(Test-Path "$ElectronDir/electron.exe") -or !(Test-Path "$EngineDir/volume-engine.exe")) { throw 'Missing x64 Electron or local engine.' }
& $Compiler "/DElectronDir=$ElectronDir" "/DEngineDir=$EngineDir" "$PSScriptRoot/installer.iss"
if ($LASTEXITCODE) { throw "Installer build failed ($LASTEXITCODE)." }
