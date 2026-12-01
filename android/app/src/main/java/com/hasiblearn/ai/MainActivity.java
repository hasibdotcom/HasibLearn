package com.hasiblearn.ai;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, true);
        applySystemBarsTheme(false, "#FFFFFF", "#FFFFFF");

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.addJavascriptInterface(new SystemBarBridge(), "HasibSystemBar");
        }
    }

    private void applySystemBarsTheme(boolean isDark, String statusHex, String navHex) {
        Window window = getWindow();
        if (window == null) return;
        try {
            window.setStatusBarColor(Color.parseColor(statusHex));
            window.setNavigationBarColor(Color.parseColor(navHex));
        } catch (Exception ignored) {}

        View decorView = window.getDecorView();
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
