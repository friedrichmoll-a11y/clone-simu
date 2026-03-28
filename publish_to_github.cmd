@echo off
setlocal
set "SCRIPT_DIR=%~dp0"

if "%~1"=="" (
  echo Usage:
  echo   publish_to_github.cmd https://github.com/USERNAME/REPO.git
  echo.
  echo Example:
  echo   publish_to_github.cmd https://github.com/friedrichmoll-a11y/clone-simu.git
  exit /b 1
)

powershell -ExecutionPolicy Bypass -File "%SCRIPT_DIR%publish_to_github.ps1" -RemoteUrl "%~1"
endlocal
