param(
  [string]$Environment = "esp32doit-devkit-v1"
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$pio = Join-Path $env:USERPROFILE ".platformio\penv\Scripts\platformio.exe"
$wokwiCli = Join-Path $env:USERPROFILE ".wokwi\bin\wokwi-cli.exe"
$logRoot = Join-Path $env:APPDATA "Code\logs"

Write-Host "== Projekt ==" -ForegroundColor Cyan
Write-Host $projectRoot
Write-Host "Environment: $Environment"

Write-Host "`n== Build ==" -ForegroundColor Cyan
& $pio run -e $Environment

Write-Host "`n== Static Check ==" -ForegroundColor Cyan
& $pio check -e $Environment

if (Test-Path $wokwiCli) {
  Write-Host "`n== Wokwi Lint ==" -ForegroundColor Cyan
  & $wokwiCli lint $projectRoot
} else {
  Write-Warning "wokwi-cli.exe nicht gefunden unter $wokwiCli"
}

if (Test-Path $logRoot) {
  $latestLog = Get-ChildItem $logRoot | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($latestLog) {
    Write-Host "`n== Letzter VS Code Log-Ordner ==" -ForegroundColor Cyan
    Write-Host $latestLog.FullName
    Get-ChildItem $latestLog.FullName -Recurse -File |
      Select-Object FullName, LastWriteTime |
      Sort-Object LastWriteTime -Descending |
      Select-Object -First 20
  }
}
