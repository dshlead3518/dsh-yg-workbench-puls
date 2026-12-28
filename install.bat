@echo off
setlocal
set "EXE=%LOCALAPPDATA%\Programs\DeepSeek Harness\DeepSeek Harness.exe"
set "CLI=%LOCALAPPDATA%\Programs\DeepSeek Harness\resources\app\dsh\node_modules\@deepseek-ai\dsh-desktop-host\lib\cli.js"
if not exist "%EXE%" (
  echo [ERROR] DeepSeek Harness.exe not found
  pause
  exit /b 1
)
if not exist "%CLI%" (
  echo [ERROR] cli.js not found
  pause
  exit /b 1
)
echo Installing dsh-yg-workbench-puls ...
"%EXE%" --expose-internals "%CLI%" plugin --profile desktop add -w "%~dp0."
if errorlevel 1 (
  echo [desktop] install failed
  pause
  exit /b 1
)
"%EXE%" --expose-internals "%CLI%" plugin --profile web add -w "%~dp0."
if errorlevel 1 (
  echo [web] install failed
  pause
  exit /b 1
)
echo Done. Restart DeepSeek Harness to see the OrangeDesk button.
pause