#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoop},
    window::{Icon, WindowBuilder},
};
use wry::{
    http::{header::CONTENT_TYPE, Response},
    WebContext, WebViewBuilder,
};

struct EmbeddedAsset {
    path: &'static str,
    mime: &'static str,
    bytes: &'static [u8],
}

const ASSETS: &[EmbeddedAsset] = &[
    EmbeddedAsset {
        path: "index.html",
        mime: "text/html; charset=utf-8",
        bytes: include_bytes!("../../index.html"),
    },
    EmbeddedAsset {
        path: "manifest.json",
        mime: "application/json; charset=utf-8",
        bytes: include_bytes!("../../manifest.json"),
    },
    EmbeddedAsset {
        path: "icons/icon.svg",
        mime: "image/svg+xml",
        bytes: include_bytes!("../../icons/icon.svg"),
    },
    EmbeddedAsset {
        path: "icons/icon-maskable.svg",
        mime: "image/svg+xml",
        bytes: include_bytes!("../../icons/icon-maskable.svg"),
    },
    EmbeddedAsset {
        path: "css/tokens.css",
        mime: "text/css; charset=utf-8",
        bytes: include_bytes!("../../css/tokens.css"),
    },
    EmbeddedAsset {
        path: "css/base.css",
        mime: "text/css; charset=utf-8",
        bytes: include_bytes!("../../css/base.css"),
    },
    EmbeddedAsset {
        path: "css/layout.css",
        mime: "text/css; charset=utf-8",
        bytes: include_bytes!("../../css/layout.css"),
    },
    EmbeddedAsset {
        path: "css/components.css",
        mime: "text/css; charset=utf-8",
        bytes: include_bytes!("../../css/components.css"),
    },
    EmbeddedAsset {
        path: "js/brands.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/brands.js"),
    },
    EmbeddedAsset {
        path: "js/catalog.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/catalog.js"),
    },
    EmbeddedAsset {
        path: "js/store.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/store.js"),
    },
    EmbeddedAsset {
        path: "js/notifications.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/notifications.js"),
    },
    EmbeddedAsset {
        path: "js/sync.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/sync.js"),
    },
    EmbeddedAsset {
        path: "js/updater.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/updater.js"),
    },
    EmbeddedAsset {
        path: "js/modal.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/modal.js"),
    },
    EmbeddedAsset {
        path: "js/calendar-peel.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/calendar-peel.js"),
    },
    EmbeddedAsset {
        path: "js/views.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/views.js"),
    },
    EmbeddedAsset {
        path: "js/app.js",
        mime: "application/javascript; charset=utf-8",
        bytes: include_bytes!("../../js/app.js"),
    },
];

fn find_asset(raw_path: &str) -> Option<&'static EmbeddedAsset> {
    let trimmed = raw_path.split('?').next().unwrap_or(raw_path).trim_start_matches('/');
    let key = if trimmed.is_empty() { "index.html" } else { trimmed };
    ASSETS.iter().find(|a| a.path == key)
}

fn persistent_data_dir() -> Option<PathBuf> {
    let base = std::env::var_os("LOCALAPPDATA")
        .or_else(|| std::env::var_os("APPDATA"))
        .map(PathBuf::from)?;
    let dir = base.join("DonguPC");
    let _ = std::fs::create_dir_all(&dir);
    Some(dir)
}

fn build_app_icon() -> Option<Icon> {
    // 64x64 RGBA icon matching Döngü's dark rounded square + light/teal cycle ring
    const S: usize = 64;
    let mut rgba = vec![0u8; S * S * 4];
    let center = (S as f32 - 1.0) / 2.0;
    let corner_r = 14.0_f32;
    let half = S as f32 / 2.0;

    for y in 0..S {
        for x in 0..S {
            let px = x as f32 + 0.5;
            let py = y as f32 + 0.5;

            // Signed distance to rounded square
            let qx = (px - half).abs() - (half - corner_r);
            let qy = (py - half).abs() - (half - corner_r);
            let d_box = qx.max(0.0).hypot(qy.max(0.0)) + qx.max(qy).min(0.0) - corner_r;
            if d_box > 0.5 {
                continue;
            }
            let alpha = ((0.5 - d_box).clamp(0.0, 1.0) * 255.0) as u8;

            // Background #161513
            let mut r = 0x16u8;
            let mut g = 0x15u8;
            let mut b = 0x13u8;

            let dx = px - center - 0.5;
            let dy = py - center - 0.5;
            let dist = dx.hypot(dy);
            let angle = dy.atan2(dx); // -PI..PI

            // Center dot #F6F5F2
            if dist <= 4.2 {
                r = 0xF6;
                g = 0xF5;
                b = 0xF2;
            } else if dist >= 12.2 && dist <= 18.2 {
                // Upper arc (light #F6F5F2) and lower arc (teal #2DD4BF)
                if angle > -2.9 && angle < -0.25 {
                    r = 0xF6;
                    g = 0xF5;
                    b = 0xF2;
                } else if angle > 0.25 && angle < 2.9 {
                    r = 0x2D;
                    g = 0xD4;
                    b = 0xBF;
                }
            }

            let idx = (y * S + x) * 4;
            rgba[idx] = r;
            rgba[idx + 1] = g;
            rgba[idx + 2] = b;
            rgba[idx + 3] = alpha;
        }
    }

    Icon::from_rgba(rgba, S as u32, S as u32).ok()
}

fn show_windows_toast(title: String, body: String) {
    std::thread::spawn(move || {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let ps_script = r#"
$title = [System.Security.SecurityElement]::Escape($env:DONGU_N_TITLE)
$body = [System.Security.SecurityElement]::Escape($env:DONGU_N_BODY)
try {
    [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null
    [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] > $null
    $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
    $xml.LoadXml("<toast><visual><binding template='ToastText02'><text id='1'>$title</text><text id='2'>$body</text></binding></visual></toast>")
    $toast = New-Object Windows.UI.Notifications.ToastNotification $xml
    $appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show($toast)
} catch {
    try {
        Add-Type -AssemblyName System.Windows.Forms
        Add-Type -AssemblyName System.Drawing
        $ni = New-Object System.Windows.Forms.NotifyIcon
        $ni.Icon = [System.Drawing.SystemIcons]::Information
        $ni.Visible = $true
        $ni.BalloonTipTitle = $env:DONGU_N_TITLE
        $ni.BalloonTipText = $env:DONGU_N_BODY
        $ni.ShowBalloonTip(5000)
        Start-Sleep -Seconds 6
        $ni.Dispose()
    } catch {}
}
"#;
        let _ = std::process::Command::new("powershell.exe")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-ExecutionPolicy",
                "Bypass",
                "-Command",
                ps_script,
            ])
            .env("DONGU_N_TITLE", title)
            .env("DONGU_N_BODY", body)
            .creation_flags(CREATE_NO_WINDOW)
            .status();
    });
}

fn main() -> wry::Result<()> {
    let event_loop = EventLoop::new();

    let mut win_builder = WindowBuilder::new()
        .with_title("Döngü — Abonelik Kontrol")
        .with_inner_size(LogicalSize::new(1260.0, 820.0))
        .with_min_inner_size(LogicalSize::new(880.0, 600.0));

    if let Some(icon) = build_app_icon() {
        win_builder = win_builder.with_window_icon(Some(icon));
    }

    let window = win_builder.build(&event_loop).expect("Pencere olusturulamadi");
    let mut web_context = WebContext::new(persistent_data_dir());

    let _webview = WebViewBuilder::new_with_web_context(&mut web_context)
        .with_custom_protocol("dongu".into(), |_webview_id, request| {
            let path = request.uri().path();
            if let Some(asset) = find_asset(path) {
                Response::builder()
                    .header(CONTENT_TYPE, asset.mime)
                    .header("Cache-Control", "no-store")
                    .status(200)
                    .body(asset.bytes.to_vec())
                    .unwrap()
                    .map(Into::into)
            } else {
                Response::builder()
                    .header(CONTENT_TYPE, "text/plain; charset=utf-8")
                    .status(404)
                    .body(b"Not Found".to_vec())
                    .unwrap()
                    .map(Into::into)
            }
        })
        .with_url("dongu://localhost/")
        .with_initialization_script(concat!(
            "window.__DONGU_DESKTOP__ = true; window.__DONGU_VERSION__ = '",
            env!("CARGO_PKG_VERSION"),
            "';"
        ))
        .with_ipc_handler(|req| {
            let msg = req.body();
            if let Some(rest) = msg.strip_prefix("NOTIFY\t") {
                let mut parts = rest.splitn(2, '\t');
                let title = parts.next().unwrap_or("Döngü").to_string();
                let body = parts.next().unwrap_or("").to_string();
                show_windows_toast(title, body);
            } else if let Some(raw_url) = msg.strip_prefix("OPEN_URL\t") {
                let url = raw_url.trim();
                if url.starts_with("https://github.com/xtrail0/dongu-abonelik-kontrol/") {
                    use std::os::windows::process::CommandExt;
                    const CREATE_NO_WINDOW: u32 = 0x08000000;
                    let _ = std::process::Command::new("rundll32.exe")
                        .args(["url.dll,FileProtocolHandler", url])
                        .creation_flags(CREATE_NO_WINDOW)
                        .spawn();
                }
            }
        })
        .with_devtools(cfg!(debug_assertions))
        .build(&window)?;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        if let Event::WindowEvent {
            event: WindowEvent::CloseRequested,
            ..
        } = event
        {
            *control_flow = ControlFlow::Exit;
        }
    });
}
