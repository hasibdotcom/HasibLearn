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
    // Track latest system bar styling so Capacitor/OEM lifecycle events never overwrite it
    private boolean lastIsDark = true;
    private String lastStatusColor = "#59030711";
    private String lastNavColor = "#99030711";

    private int lastTopInsetCssPx = 0;
    private int lastBottomInsetCssPx = 0;
    private int lastLeftInsetCssPx = 0;
    private int lastRightInsetCssPx = 0;
    private long lastBackPressedMs = 0L;

    private final Handler uiHandler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        applySystemBarsTheme(lastIsDark, lastStatusColor, lastNavColor);

        setupEdgeToEdgeInsetsListener(window);
        setupHardwareBackDispatcher();

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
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

    private void setupEdgeToEdgeInsetsListener(Window window) {
        if (window == null) return;
        View decorView = window.getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(decorView, (v, insets) -> {
            Insets systemBars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            float density = getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 1f;

            lastTopInsetCssPx = Math.max(0, Math.round(systemBars.top / density));
            lastBottomInsetCssPx = Math.max(0, Math.round(systemBars.bottom / density));
            lastLeftInsetCssPx = Math.max(0, Math.round(systemBars.left / density));
            lastRightInsetCssPx = Math.max(0, Math.round(systemBars.right / density));

            injectSafeAreaCssVars();
            return insets;
        });
        ViewCompat.requestApplyInsets(decorView);
    }

    private void injectSafeAreaCssVars() {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        final String js =
            "(function(){" +
            "var r=document.documentElement;" +
            "if(!r)return;" +
            "r.style.setProperty('--hl-safe-top','max(env(safe-area-inset-top, 0px), " + lastTopInsetCssPx + "px)');" +
            "r.style.setProperty('--hl-safe-bottom','max(env(safe-area-inset-bottom, 0px), " + lastBottomInsetCssPx + "px)');" +
            "r.style.setProperty('--hl-safe-left','max(env(safe-area-inset-left, 0px), " + lastLeftInsetCssPx + "px)');" +
            "r.style.setProperty('--hl-safe-right','max(env(safe-area-inset-right, 0px), " + lastRightInsetCssPx + "px)');" +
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

        window.clearFlags(
            WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS |
            WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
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
        decorView.setBackgroundColor(isDark ? Color.parseColor("#030711") : Color.parseColor("#F1F4F8"));

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!isDark);
            controller.setAppearanceLightNavigationBars(!isDark);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(false);
            window.setStatusBarContrastEnforced(false);
        }
    }

    public class SystemBarBridge {
        @JavascriptInterface
        public void setTheme(final boolean isDark, final String statusColor, final String navColor) {
            runOnUiThread(() -> applySystemBarsTheme(isDark, statusColor, navColor));
        }
    }
}
