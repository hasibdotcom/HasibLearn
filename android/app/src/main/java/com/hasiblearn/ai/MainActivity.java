package com.hasiblearn.ai;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    // Track latest solid opaque system bar styling so Capacitor/OEM lifecycle events never overwrite it
    private boolean lastIsDark = true;
    private String lastStatusColor = "#030711";
    private String lastNavColor = "#030711";

    private long lastBackPressedMs = 0L;

    private final Handler uiHandler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, true);
        applySystemBarsTheme(lastIsDark, lastStatusColor, lastNavColor);

        setupSafeSystemInsetsListener(window);
        setupHardwareBackDispatcher();

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            if (settings != null) {
                settings.setCacheMode(WebSettings.LOAD_DEFAULT);
                settings.setDomStorageEnabled(true);
            }
            webView.addJavascriptInterface(new SystemBarBridge(), "HasibSystemBar");

            this.bridge.addWebViewListener(new WebViewListener() {
                @Override
                public void onPageLoaded(WebView view) {
                    super.onPageLoaded(view);
                    injectSafeAreaCssVars();
                    applySystemBarsTheme(lastIsDark, lastStatusColor, lastNavColor);
                }
            });
        }

        // Re-apply after Capacitor's SystemBars plugin completes its posted initSystemBars() runnable
        uiHandler.post(() -> applySystemBarsTheme(lastIsDark, lastStatusColor, lastNavColor));
        uiHandler.postDelayed(() -> applySystemBarsTheme(lastIsDark, lastStatusColor, lastNavColor), 180);
    }

    private void setupHardwareBackDispatcher() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = (bridge != null) ? bridge.getWebView() : null;
                if (webView == null) {
                    handleRootExitPrompt();
                    return;
                }
                final String currentUrl = webView.getUrl() != null ? webView.getUrl() : "";
                if (currentUrl.contains("offline.html")) {
                    handleRootExitPrompt();
                    return;
                }
                webView.evaluateJavascript(
                    "(function(){try{return typeof window.__hasibHandleBackPress==='function'&&Boolean(window.__hasibHandleBackPress());}catch(e){return false;}})();",
                    result -> {
                        if ("true".equals(result)) {
                            return;
                        }
                        handleRootExitPrompt();
                    }
                );
            }
        });
    }

    private void handleRootExitPrompt() {
        long now = System.currentTimeMillis();
        if (now - lastBackPressedMs <= 2000L) {
            finish();
        } else {
            lastBackPressedMs = now;
            Toast.makeText(
                MainActivity.this,
                "অ্যাপ থেকে বের হতে আবার ব্যাক চাপুন",
                Toast.LENGTH_SHORT
            ).show();
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        applySystemBarsTheme(lastIsDark, lastStatusColor, lastNavColor);
        injectSafeAreaCssVars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applySystemBarsTheme(lastIsDark, lastStatusColor, lastNavColor);
            injectSafeAreaCssVars();
        }
    }

    private void setupSafeSystemInsetsListener(Window window) {
        if (window == null) return;
        final View contentView = window.findViewById(android.R.id.content);
        if (contentView == null) return;

        ViewCompat.setOnApplyWindowInsetsListener(contentView, (v, insets) -> {
            Insets systemBars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            int bottomPad = Math.max(systemBars.bottom, ime.bottom);

            if (systemBars.left > 0 || systemBars.top > 0 || systemBars.right > 0 || bottomPad > 0) {
                v.setPadding(systemBars.left, systemBars.top, systemBars.right, bottomPad);
                injectSafeAreaCssVars();
                return WindowInsetsCompat.CONSUMED;
            }

            v.setPadding(0, 0, 0, 0);
            injectSafeAreaCssVars();
            return ViewCompat.onApplyWindowInsets(v, insets);
        });
        ViewCompat.requestApplyInsets(contentView);
    }

    private void injectSafeAreaCssVars() {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        // System bars are strictly outside the WebView viewport (no edge-to-edge overlap), so CSS safe insets stay 0px to avoid double-padding.
        final String js =
            "(function(){" +
            "var r=document.documentElement;" +
            "if(!r)return;" +
            "r.style.setProperty('--hl-safe-top','0px');" +
            "r.style.setProperty('--hl-safe-bottom','0px');" +
            "r.style.setProperty('--hl-safe-left','0px');" +
            "r.style.setProperty('--hl-safe-right','0px');" +
            "})();";

        uiHandler.post(() -> {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().evaluateJavascript(js, null);
            }
        });
    }

    private void applySystemBarsTheme(boolean isDark, String statusHex, String navHex) {
        lastIsDark = isDark;
        if (statusHex != null && !statusHex.isEmpty()) lastStatusColor = statusHex;
        if (navHex != null && !navHex.isEmpty()) lastNavColor = navHex;

        Window window = getWindow();
        if (window == null) return;

        WindowCompat.setDecorFitsSystemWindows(window, true);
        window.clearFlags(
            WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS |
            WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION |
            WindowManager.LayoutParams.FLAG_FULLSCREEN |
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
        );
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

        try {
            window.setStatusBarColor(Color.parseColor(lastStatusColor));
        } catch (Exception ignored) {
            window.setStatusBarColor(Color.TRANSPARENT);
        }

        try {
            window.setNavigationBarColor(Color.parseColor(lastNavColor));
        } catch (Exception ignored) {
            window.setNavigationBarColor(Color.TRANSPARENT);
        }

        View decorView = window.getDecorView();
        decorView.setBackgroundColor(isDark ? Color.parseColor("#030711") : Color.parseColor("#FFFFFF"));

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!isDark);
            controller.setAppearanceLightNavigationBars(!isDark);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(true);
            window.setStatusBarContrastEnforced(false);
        }
    }

    public class SystemBarBridge {
        @JavascriptInterface
        public void setTheme(final boolean isDark, final String statusColor, final String navColor) {
            runOnUiThread(() -> applySystemBarsTheme(isDark, statusColor, navColor));
        }

        @JavascriptInterface
        public void clearWebCache(final String targetUrl) {
            runOnUiThread(() -> {
                WebView webView = (bridge != null) ? bridge.getWebView() : null;
                if (webView == null) return;
                try {
                    webView.clearCache(true);
                } catch (Exception ignored) {}
                if (targetUrl != null && (targetUrl.startsWith("https://") || targetUrl.startsWith("http://"))) {
                    webView.loadUrl(targetUrl);
                } else {
                    webView.reload();
                }
            });
        }
    }
}
