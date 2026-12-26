$ErrorActionPreference = 'Stop'
$MobileRoot = $PSScriptRoot
if (-not $MobileRoot) { $MobileRoot = (Get-Location).Path }

$GradleBat = Join-Path $env:USERPROFILE '.gradle\wrapper\dists\gradle-8.11.1-bin\bpt9gzteqjrbo1mjrsomdt32c\gradle-8.11.1\bin\gradle.bat'
if (-not (Test-Path -LiteralPath $GradleBat)) {
    $cmd = Get-Command gradle -ErrorAction SilentlyContinue
    if ($cmd) { $GradleBat = $cmd.Source } else { throw "Gradle bulunamadi." }
}

Push-Location $MobileRoot
try {
    & $GradleBat assembleRelease --no-daemon
    if ($LASTEXITCODE -ne 0) { throw "Gradle derlemesi basarisiz ($LASTEXITCODE)" }

    $SrcApk = Join-Path $MobileRoot 'app\build\outputs\apk\release\app-release.apk'
    $DstApk = Join-Path $MobileRoot 'Dongu-Mobil.apk'
    Copy-Item -LiteralPath $SrcApk -Destination $DstApk -Force
    Write-Host ""
    Write-Host "[OK] APK hazir: $DstApk" -ForegroundColor Green
} finally {
    Pop-Location
}
