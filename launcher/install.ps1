# 바탕화면 아이콘 + 윈도우 로그인 시 자동 실행 등록 (해제: install_windows.bat -Remove)
param([switch]$Remove, [switch]$Quiet)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$icon = Join-Path $PSScriptRoot 'ssalmeok.ico'
$desktop = Join-Path ([Environment]::GetFolderPath('Desktop')) '쌀먹 레이더.lnk'
$startup = Join-Path ([Environment]::GetFolderPath('Startup')) '쌀먹 레이더 자동 동기화.lnk'

if ($Remove) {
  foreach ($p in $desktop, $startup) { if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p; Write-Host "삭제: $p" } }
  return
}

foreach ($tool in 'node', 'git') {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
    Write-Host "$tool 이(가) 설치되어 있지 않습니다. 설치한 뒤 다시 실행해 주세요." -ForegroundColor Yellow
    exit 1
  }
}

$shell = New-Object -ComObject WScript.Shell
function New-RadarShortcut($Path, $Target, $Description) {
  $lnk = $shell.CreateShortcut($Path)
  $lnk.TargetPath = $Target
  $lnk.WorkingDirectory = $root
  $lnk.IconLocation = "$icon,0"
  $lnk.WindowStyle = 7
  $lnk.Description = $Description
  $lnk.Save()
  Write-Host "등록: $Path"
}
New-RadarShortcut $desktop (Join-Path $PSScriptRoot 'open_radar.bat') '자동 동기화를 켜고 쌀먹 레이더 사이트를 엽니다'
New-RadarShortcut $startup (Join-Path $root 'auto_sync_github.bat') '로그인할 때 쌀먹 레이더 자동 동기화를 켭니다'
Write-Host '완료! 바탕화면의 [쌀먹 레이더] 아이콘을 더블클릭하세요.' -ForegroundColor Green
