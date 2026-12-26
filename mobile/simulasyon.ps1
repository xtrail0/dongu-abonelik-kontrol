param(
    [int]$PreferredPort = 8085,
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
    '.json' = 'application/json; charset=utf-8'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.webp' = 'image/webp'
    '.ico'  = 'image/x-icon'
}

$Listener = $null
$Port = $PreferredPort

for ($p = $PreferredPort; $p -le ($PreferredPort + 10); $p++) {
    $tryListener = New-Object System.Net.HttpListener
    $tryListener.Prefixes.Add("http://localhost:$p/")
    try {
        $tryListener.Start()
        $Listener = $tryListener
        $Port = $p
        break
    } catch {
        try { $tryListener.Close() } catch {}
    }
}

if (-not $Listener) {
    Write-Host "Hata: $PreferredPort-$($PreferredPort + 10) araliginda musait port bulunamadi." -ForegroundColor Red
    exit 1
}

$SimUrl = "http://localhost:$Port/simulasyon.html"
Write-Host ""
Write-Host "  =============================================" -ForegroundColor DarkGray
Write-Host "   Dongu Mobil - Telefon Simulasyonu Aktif" -ForegroundColor Cyan
Write-Host "  =============================================" -ForegroundColor DarkGray
Write-Host ""
Write-Host "   Adres: $SimUrl" -ForegroundColor Green
Write-Host "   Durdurmak icin Ctrl+C tuslarina basin." -ForegroundColor DarkGray
Write-Host ""

if (-not $NoBrowser) {
    try { Start-Process $SimUrl } catch {}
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
                $rawPath = '/simulasyon.html'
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
