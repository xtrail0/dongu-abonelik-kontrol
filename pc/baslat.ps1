param(
    [int]$PreferredPort = 8080,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
if (-not $Root) { $Root = (Get-Location).Path }

$MimeTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.htm'  = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.mjs'  = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.webp' = 'image/webp'
    '.ico'  = 'image/x-icon'
    '.woff2' = 'font/woff2'
    '.txt'  = 'text/plain; charset=utf-8'
}

function Get-LocalIPv4 {
    try {
        $ips = [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() |
            Where-Object {
                $_.OperationalStatus -eq 'Up' -and
                $_.NetworkInterfaceType -ne 'Loopback' -and
                $_.Description -notmatch 'Virtual|Hyper-V|WSL|Bluetooth|Loopback'
            } |
            ForEach-Object { $_.GetIPProperties().UnicastAddresses } |
            Where-Object {
                $_.Address.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork -and
                $_.Address.ToString() -notlike '169.254.*'
            } |
            Select-Object -ExpandProperty Address
        if ($ips) {
            return ($ips | Select-Object -First 1).ToString()
        }
    } catch {}
    return $null
}

$Listener = $null
$Port = $PreferredPort
$BindWildcard = $true

for ($p = $PreferredPort; $p -le ($PreferredPort + 10); $p++) {
    $localListener = New-Object System.Net.HttpListener
    $localListener.Prefixes.Add("http://localhost:$p/")
    try {
        $localListener.Start()
        $Listener = $localListener
        $Port = $p
        $BindWildcard = $false
        break
    } catch {
        try { $localListener.Close() } catch {}
    }

    $tryListener = New-Object System.Net.HttpListener
    $tryListener.Prefixes.Add("http://+:$p/")
    try {
        $tryListener.Start()
        $Listener = $tryListener
        $Port = $p
        $BindWildcard = $true
        break
    } catch {
        try { $tryListener.Close() } catch {}
    }
}

if (-not $Listener) {
    Write-Host "Hata: $PreferredPort-$($PreferredPort + 10) araliginda musait port bulunamadi." -ForegroundColor Red
    exit 1
}

$LocalUrl = "http://localhost:$Port/?v=3"
$LanIp = Get-LocalIPv4

Write-Host ""
Write-Host "  =============================================" -ForegroundColor DarkGray
Write-Host "   Dongu PC - Abonelik Kontrol Sunucusu Aktif" -ForegroundColor Cyan
Write-Host "  =============================================" -ForegroundColor DarkGray
Write-Host ""
Write-Host "   PC'den erisim     : $LocalUrl" -ForegroundColor Green
Write-Host "   (Mobil surum artik ayri bir Android APK olarak mobile/ klasorundedir)" -ForegroundColor DarkGray
Write-Host ""
Write-Host "   Durdurmak icin Ctrl+C tuslarina basin." -ForegroundColor DarkGray
Write-Host ""

if (-not $NoBrowser) {
    try { Start-Process $LocalUrl } catch {}
}

$FullRoot = [System.IO.Path]::GetFullPath($Root)

try {
    while ($Listener.IsListening) {
        $context = $Listener.GetContext()
        $req = $context.Request
        $res = $context.Response

        try {
            $rawPath = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)
            if ([string]::IsNullOrEmpty($rawPath) -or $rawPath -eq '/') {
                $rawPath = '/index.html'
            }

            $relPath = $rawPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
            $fullPath = [System.IO.Path]::GetFullPath((Join-Path $FullRoot $relPath))

            if (-not $fullPath.StartsWith($FullRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
                $res.StatusCode = 403
                $bytes = [System.Text.Encoding]::UTF8.GetBytes('Forbidden')
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
            } elseif (Test-Path -LiteralPath $fullPath -PathType Leaf) {
                $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
                $res.ContentType = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { 'application/octet-stream' }
                $res.StatusCode = 200
                $res.Headers.Add('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
                $res.Headers.Add('Pragma', 'no-cache')
                $res.Headers.Add('Expires', '0')
                $bytes = [System.IO.File]::ReadAllBytes($fullPath)
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $res.StatusCode = 404
                $res.ContentType = 'text/plain; charset=utf-8'
                $bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $rawPath")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
            }
        } catch {
            try {
                $res.StatusCode = 500
                $bytes = [System.Text.Encoding]::UTF8.GetBytes('Internal Server Error')
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
            } catch {}
        } finally {
            try { $res.OutputStream.Close() } catch {}
        }
    }
} finally {
    try { $Listener.Stop(); $Listener.Close() } catch {}
}
