$ErrorActionPreference = 'Stop'
$PcRoot = $PSScriptRoot
if (-not $PcRoot) { $PcRoot = (Get-Location).Path }
$DesktopDir = Join-Path $PcRoot 'desktop'

Push-Location $DesktopDir
try {
    cargo build --release --offline
    if ($LASTEXITCODE -ne 0) { throw "Cargo derlemesi basarisiz ($LASTEXITCODE)" }

    $LoaderDll = Get-ChildItem -Path (Join-Path $DesktopDir 'target\release\build\webview2-com-sys') -Filter 'WebView2Loader.dll' -Recurse -ErrorAction SilentlyContinue |
        Where-Object { $_.FullName -match '\\out\\x64\\WebView2Loader\.dll$' } |
        Select-Object -First 1
    if (-not $LoaderDll) {
        throw "WebView2Loader.dll (x64) bulunamadi."
    }
    $DstDll = Join-Path $PcRoot 'WebView2Loader.dll'
    Copy-Item -LiteralPath $LoaderDll.FullName -Destination $DstDll -Force

    $LauncherSrc = Join-Path $DesktopDir 'src\launcher.rs'
    $DstExe = Join-Path $PcRoot 'Dongu-PC.exe'
    rustc --edition 2021 -O -C opt-level=z -C strip=symbols -o $DstExe $LauncherSrc
    if ($LASTEXITCODE -ne 0) { throw "Tek dosya launcher derlemesi basarisiz ($LASTEXITCODE)" }

    Write-Host ""
    Write-Host "[OK] Tek dosya PC uygulamasi hazir: $DstExe" -ForegroundColor Green
    Write-Host "[OK] DLL gomulu olarak eklendi (ayri DLL tasimaya gerek yok)" -ForegroundColor Green
} finally {
    Pop-Location
}
