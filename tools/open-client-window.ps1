<#
  PigHoush 客户端模式：等服务就绪后，用 Edge/Chrome 的「应用模式」开独立窗口
  ——没有地址栏、收藏夹、标签页，就一个干净的 PigHoush。
  本脚本只负责开窗口，不负责起服务（服务由 启动 PigHoush 客户端模式.bat 先行启动）。
#>
param(
    [int]$Port = 0,
    [switch]$NoWait
)

$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent (Split-Path -Parent $PSCommandPath)   # tools/ 的上一级 = 工程根

function Say($msg, $color = 'Gray') {
    Write-Host $msg -ForegroundColor $color
}

# ---- 定端口：参数 > TELA_PORT > 配置文件 > 默认 ----
if ($Port -le 0 -and $env:TELA_PORT) {
    try { $Port = [int]$env:TELA_PORT } catch { $Port = 0 }
}
if ($Port -le 0) {
    $py = 'python'
    $portablePy = Join-Path $root 'runtime\python\python.exe'
    if (Test-Path -LiteralPath $portablePy) { $py = $portablePy }
    try {
        $portTxt = (& $py -c "from app.settings import load;print(load().port)" 2>$null)
        if ($portTxt -match '^\s*(\d+)\s*$') { $Port = [int]$Matches[1] }
    } catch { }
}
if ($Port -le 0) { $Port = 17861 }
$url = "http://127.0.0.1:$Port/"
Say "客户端模式：$url" 'Cyan'

# ---- 等服务就绪（最多 45 秒） ----
if (-not $NoWait) {
    Say "等服务就绪…"
    $ready = $false
    for ($i = 0; $i -lt 45; $i++) {
        try {
            $resp = Invoke-WebRequest -Uri ("$url" + "healthz") -UseBasicParsing -TimeoutSec 2
            if ($resp.StatusCode -eq 200) { $ready = $true; break }
        } catch { }
        Start-Sleep -Milliseconds 1000
    }
    if (-not $ready) {
        Say "等服务超时：请确认 PigHoush 服务已经启动（先跑一次 启动 PigHoush Tela.bat）。" 'Yellow'
        Say "仍然打开窗口，如果白屏等几秒再刷新。" 'Yellow'
    } else {
        Say "服务就绪。" 'Green'
    }
}

# ---- 找浏览器：Edge 优先，Chrome 备选 ----
$browsers = @(
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
)
$browser = $browsers | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if ($browser) {
    $name = if ($browser -like '*msedge*') { 'Edge' } else { 'Chrome' }
    Say "用 $name 应用模式开窗口（无地址栏，任务栏有自己的图标）。"
    Start-Process -FilePath $browser -ArgumentList @('--app=' + $url, '--window-size=1500,920')
} else {
    Say "本机没找到 Edge / Chrome，用默认浏览器普通打开。" 'Yellow'
    Start-Process $url
}
