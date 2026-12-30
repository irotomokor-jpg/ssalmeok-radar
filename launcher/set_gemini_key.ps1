# Gemini API 키를 저장소 밖(내 사용자 폴더)에 저장. 입력한 글자는 화면에 보이지 않음
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:USERPROFILE '.ssalmeok-radar'
$file = Join-Path $dir 'gemini_key.txt'
Write-Host 'Gemini API 키를 붙여넣고 Enter를 누르세요. (화면에는 *로 보입니다)' -ForegroundColor Cyan
$secure = Read-Host '키' -AsSecureString
$key = (New-Object System.Net.NetworkCredential('', $secure)).Password.Trim()
if ($key.Length -lt 20 -or $key -match '\s') {
  Write-Host '키 형식이 아닌 것 같아 저장하지 않았습니다. 다시 실행해 주세요.' -ForegroundColor Yellow
  exit 1
}
New-Item -ItemType Directory -Force -Path $dir | Out-Null
[System.IO.File]::WriteAllText($file, $key)
Write-Host "저장했습니다: $file" -ForegroundColor Green
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
& node (Join-Path (Split-Path $PSScriptRoot -Parent) 'src\ai_titles.mjs')
