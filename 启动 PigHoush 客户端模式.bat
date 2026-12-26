@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
echo 正在启动 PigHoush（客户端模式：独立窗口，无地址栏）...

rem 第一步：起服务（已在跑就跳过，不重复启动，也不开普通浏览器窗口）
where pwsh >nul 2>nul
if errorlevel 1 (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\start-tela.ps1" -NoOpen
) else (
  pwsh -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\start-tela.ps1" -NoOpen
)

rem 第二步：等服务就绪，用 Edge/Chrome 应用模式开独立窗口
where pwsh >nul 2>nul
if errorlevel 1 (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\open-client-window.ps1"
) else (
  pwsh -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\open-client-window.ps1"
)

if errorlevel 1 (
  echo.
  echo 打开窗口失败：看上面的提示。服务本身仍在后台运行。
  pause >nul
)
