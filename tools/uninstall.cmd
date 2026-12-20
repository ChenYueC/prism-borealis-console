@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
set "NODE_BIN="
for /f "delims=" %%I in ('where node 2^>nul') do (
  set "NODE_BIN=%%I"
  goto :RUN_NODE
)
if exist "%LOCALAPPDATA%\Programs\Antigravity\Antigravity.exe" (
  set "ELECTRON_RUN_AS_NODE=1"
  "%LOCALAPPDATA%\Programs\Antigravity\Antigravity.exe" "%SCRIPT_DIR%install.mjs" --uninstall %*
  goto :DONE
)
if exist "%ProgramFiles%\Antigravity\Antigravity.exe" (
  set "ELECTRON_RUN_AS_NODE=1"
  "%ProgramFiles%\Antigravity\Antigravity.exe" "%SCRIPT_DIR%install.mjs" --uninstall %*
  goto :DONE
)
echo [Borealis] Neither node.exe nor Antigravity.exe was found.
exit /b 1
:RUN_NODE
"%NODE_BIN%" "%SCRIPT_DIR%install.mjs" --uninstall %*
:DONE
set "EXIT_CODE=%ERRORLEVEL%"
if "%EXIT_CODE%"=="0" (
  echo [Borealis] Uninstall finished.
) else (
  echo [Borealis] Uninstall failed with code %EXIT_CODE%.
)
if not defined BOREALIS_NO_PAUSE pause
exit /b %EXIT_CODE%
