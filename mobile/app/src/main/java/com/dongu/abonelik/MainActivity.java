package com.dongu.abonelik;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

public class MainActivity extends Activity {

    private static final String PREFS_NAME = "dongu_mobile_prefs";
    private static final String KEY_STATE = "state_json";
    private static final String KEY_THEME = "theme_mode";
    private static final String KEY_SYNC_SESSION = "sync_session_json";
    private static final String KEY_ONBOARDING = "onboarding_done";
    private static final int FILE_CHOOSER_REQUEST = 4091;
    private static final int NOTIF_PERMISSION_REQUEST = 4092;

    private FrameLayout rootLayout;
    private WebView webView;
    private SharedPreferences prefs;
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingTestTitle;
    private String pendingTestBody;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        PaymentNotificationReceiver.ensureChannel(this);

        boolean initialDark = resolveInitialDarkTheme();
        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(initialDark ? Color.parseColor("#0E0E0F") : Color.parseColor("#F6F5F2"));

        // Handle Android 15 (API 35) edge-to-edge cleanly with system bar insets
        rootLayout.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets sys = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.ime()
                );
                view.setPadding(sys.left, sys.top, sys.right, sys.bottom);
            } else {
                view.setPadding(
                        insets.getSystemWindowInsetLeft(),
                        insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(),
                        insets.getSystemWindowInsetBottom()
                );
            }
            return insets;
        });

        webView = new WebView(this);
        webView.setBackgroundColor(Color.TRANSPARENT);
        webView.setOverScrollMode(View.OVER_SCROLL_ALWAYS);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url != null && url.startsWith("file:///android_asset/")) {
                    return false;
                }
                if (url != null && (url.startsWith("http://") || url.startsWith("https://"))) {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        startActivity(intent);
                    } catch (ActivityNotFoundException ignored) {}
                    return true;
                }
                return false;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle("Döngü")
                        .setMessage(message)
                        .setPositiveButton("Tamam", (d, w) -> result.confirm())
                        .setOnCancelListener(d -> result.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle("Döngü")
                        .setMessage(message)
                        .setPositiveButton("Evet", (d, w) -> result.confirm())
                        .setNegativeButton("Vazgeç", (d, w) -> result.cancel())
                        .setOnCancelListener(d -> result.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;

                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "*/*"});
                try {
                    startActivityForResult(Intent.createChooser(intent, "Yedek Dosyası Seç"), FILE_CHOOSER_REQUEST);
                    return true;
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "Dosya yöneticisi bulunamadı.", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });

        rootLayout.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
        setContentView(rootLayout);

        applySystemBarsTheme(initialDark);
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    private boolean resolveInitialDarkTheme() {
        String saved = prefs.getString(KEY_THEME, "");
        if ("dark".equals(saved)) return true;
        if ("light".equals(saved)) return false;
        int mode = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    private void applySystemBarsTheme(boolean isDark) {
        int bgColor = isDark ? Color.parseColor("#0E0E0F") : Color.parseColor("#F6F5F2");
        if (rootLayout != null) {
            rootLayout.setBackgroundColor(bgColor);
        }
        Window window = getWindow();
        window.setStatusBarColor(bgColor);
        window.setNavigationBarColor(bgColor);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(isDark ? 0 : mask, mask);
            }
        } else {
            int flags = window.getDecorView().getSystemUiVisibility();
            if (isDark) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
            } else {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
            }
            window.getDecorView().setSystemUiVisibility(flags);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQUEST) {
            if (filePathCallback != null) {
                Uri[] results = null;
                if (resultCode == Activity.RESULT_OK && data != null) {
                    if (data.getData() != null) {
                        results = new Uri[]{data.getData()};
                    } else if (data.getClipData() != null && data.getClipData().getItemCount() > 0) {
                        ClipData clip = data.getClipData();
                        results = new Uri[clip.getItemCount()];
                        for (int i = 0; i < clip.getItemCount(); i++) {
                            results[i] = clip.getItemAt(i).getUri();
                        }
                    }
                }
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == NOTIF_PERMISSION_REQUEST) {
            boolean granted = grantResults != null
                    && grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED;

            if (granted && pendingTestTitle != null) {
                PaymentNotificationReceiver.showNotification(this, 2199, pendingTestTitle, pendingTestBody);
                Toast.makeText(this, "Test bildirimi gönderildi.", Toast.LENGTH_SHORT).show();
            }
            pendingTestTitle = null;
            pendingTestBody = null;

            PaymentNotificationReceiver.scheduleFromPrefs(this);
            if (webView != null) {
                webView.evaluateJavascript(
                        "(function(){ if(window.Dongu && window.Dongu.Notifications && window.Dongu.Notifications.onNativePermissionResult){ window.Dongu.Notifications.onNativePermissionResult(" + (granted ? "true" : "false") + "); } })()",
                        null
                );
            }
            return;
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript(
                "(function(){ return window.Dongu && window.Dongu.App && window.Dongu.App.handleAndroidBack ? window.Dongu.App.handleAndroidBack() : false; })()",
                value -> {
                    if (!"true".equals(value)) {
                        MainActivity.super.onBackPressed();
                    }
                }
        );
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private class AndroidBridge {
        @JavascriptInterface
        public String loadState() {
            return prefs.getString(KEY_STATE, "");
        }

        @JavascriptInterface
        public void saveState(String json) {
            if (json == null) return;
            prefs.edit().putString(KEY_STATE, json).apply();
        }

        @JavascriptInterface
        public String loadTheme() {
            return prefs.getString(KEY_THEME, "");
        }

        @JavascriptInterface
        public void saveTheme(String theme) {
            if ("dark".equals(theme) || "light".equals(theme)) {
                prefs.edit().putString(KEY_THEME, theme).apply();
            }
        }

        @JavascriptInterface
        public String loadSyncSession() {
            return prefs.getString(KEY_SYNC_SESSION, "");
        }

        @JavascriptInterface
        public void saveSyncSession(String json) {
            prefs.edit().putString(KEY_SYNC_SESSION, json != null ? json : "").apply();
        }

        @JavascriptInterface
        public String loadOnboarding() {
            return prefs.getString(KEY_ONBOARDING, "");
        }

        @JavascriptInterface
        public void saveOnboarding(String val) {
            prefs.edit().putString(KEY_ONBOARDING, val != null ? val : "").apply();
        }

        @JavascriptInterface
        public void setSystemTheme(boolean isDark) {
            runOnUiThread(() -> applySystemBarsTheme(isDark));
        }

        @JavascriptInterface
        public void shareBackup(String json) {
            runOnUiThread(() -> {
                Intent share = new Intent(Intent.ACTION_SEND);
                share.setType("text/plain");
                share.putExtra(Intent.EXTRA_SUBJECT, "Döngü Abonelik Yedeği");
                share.putExtra(Intent.EXTRA_TEXT, json != null ? json : "");
                startActivity(Intent.createChooser(share, "Yedeği Paylaş"));
            });
        }

        @JavascriptInterface
        public String getAppVersion() {
            try {
                String v = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
                return v != null && !v.isEmpty() ? v : "1.1.0";
            } catch (Exception e) {
                return "1.1.0";
            }
        }

        @JavascriptInterface
        public void openExternalUrl(String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(intent);
                } catch (ActivityNotFoundException ignored) {}
            });
        }

        @JavascriptInterface
        public void showToast(String message) {
            runOnUiThread(() -> Toast.makeText(MainActivity.this, message, Toast.LENGTH_SHORT).show());
        }

        @JavascriptInterface
        public String getNotificationPermissionStatus() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                if (PaymentNotificationReceiver.hasNotificationPermission(MainActivity.this)) {
                    return "granted";
                }
                boolean askedBefore = prefs.getBoolean("notif_perm_asked", false);
                if (askedBefore && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
                    return "blocked";
                }
                return "prompt";
            }
            return "granted";
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    if (PaymentNotificationReceiver.hasNotificationPermission(MainActivity.this)) {
                        if (webView != null) {
                            webView.evaluateJavascript(
                                    "(function(){ if(window.Dongu && window.Dongu.Notifications && window.Dongu.Notifications.onNativePermissionResult){ window.Dongu.Notifications.onNativePermissionResult(true); } })()",
                                    null
                            );
                        }
                        return;
                    }
                    prefs.edit().putBoolean("notif_perm_asked", true).apply();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIF_PERMISSION_REQUEST);
                } else {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "(function(){ if(window.Dongu && window.Dongu.Notifications && window.Dongu.Notifications.onNativePermissionResult){ window.Dongu.Notifications.onNativePermissionResult(true); } })()",
                                null
                        );
                    }
                }
            });
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            runOnUiThread(() -> {
                Intent intent = new Intent();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                    intent.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
                } else {
                    intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.fromParts("package", getPackageName(), null));
                }
                try {
                    startActivity(intent);
                } catch (ActivityNotFoundException ignored) {}
            });
        }

        @JavascriptInterface
        public void syncNotifications(boolean enabled, String scheduleJson) {
            prefs.edit()
                    .putBoolean(PaymentNotificationReceiver.KEY_NOTIF_ENABLED, enabled)
                    .putString(PaymentNotificationReceiver.KEY_NOTIF_SCHEDULE, scheduleJson != null ? scheduleJson : "[]")
                    .apply();
            PaymentNotificationReceiver.scheduleFromPrefs(MainActivity.this);
        }

        @JavascriptInterface
        public void sendTestNotification(String title, String body) {
            runOnUiThread(() -> {
                String safeTitle = title != null ? title : "Döngü — Test Bildirimi";
                String safeBody = body != null ? body : "Bildirimler başarıyla çalışıyor.";
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                        && !PaymentNotificationReceiver.hasNotificationPermission(MainActivity.this)) {
                    boolean askedBefore = prefs.getBoolean("notif_perm_asked", false);
                    if (askedBefore && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
                        openNotificationSettings();
                        return;
                    }
                    pendingTestTitle = safeTitle;
                    pendingTestBody = safeBody;
                    prefs.edit().putBoolean("notif_perm_asked", true).apply();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIF_PERMISSION_REQUEST);
                    return;
                }
                PaymentNotificationReceiver.showNotification(MainActivity.this, 2199, safeTitle, safeBody);
            });
        }
    }
}
