package com.hasiblearn.ai;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private static final String LIVE_PRODUCTION_URL = "https://hasiblearn.onrender.com";
    private static final int MAX_SILENT_RETRIES = 2;
    private static final String OTP_NOTIFICATION_CHANNEL_ID = "hasiblearn_otp_alerts_v1";
    private static final String OTP_NOTIFICATION_CHANNEL_NAME = "OTP & Verification Alerts";
    private static final int REQ_POST_NOTIFICATIONS = 1042;

    // Track latest solid opaque system bar styling so Capacitor/OEM lifecycle events never overwrite it
    private boolean lastIsDark = true;
    private String lastStatusColor = "#030711";
    private String lastNavColor = "#030711";

    private long lastBackPressedMs = 0L;
    private int transientRetryCount = 0;
    private boolean isInFacebookOAuthFlow = false;
    private Runnable pendingRetryRunnable = null;
    private LinearLayout reconnectingOverlay = null;
    private TextView reconnectingLabel = null;
    private String pendingNotifTitle = null;
    private String pendingNotifBody = null;
    private String pendingNotifTag = null;
    private String pendingNotifActionLabel = null;
    private String pendingNotifInboxUrl = null;

    private final Handler uiHandler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, true);
        applySystemBarsTheme(lastIsDark, lastStatusColor, lastNavColor);

        ensureOtpNotificationChannel();
        requestPostNotificationsPermissionIfNeeded();
        setupSafeSystemInsetsListener(window);
        setupHardwareBackDispatcher();

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            if (settings != null) {
                settings.setCacheMode(WebSettings.LOAD_DEFAULT);
                settings.setDomStorageEnabled(true);
            }
            try {
                CookieManager cookieManager = CookieManager.getInstance();
                cookieManager.setAcceptCookie(true);
                cookieManager.setAcceptThirdPartyCookies(webView, true);
            } catch (Exception ignored) {}
            webView.addJavascriptInterface(new SystemBarBridge(), "HasibSystemBar");

            setupReconnectingOverlay(webView);
            this.bridge.setWebViewClient(new ResilientBridgeWebViewClient(this.bridge));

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

    private void setupReconnectingOverlay(WebView webView) {
        if (webView == null || !(webView.getParent() instanceof ViewGroup)) return;
        ViewGroup parent = (ViewGroup) webView.getParent();

        LinearLayout overlay = new LinearLayout(this);
        overlay.setOrientation(LinearLayout.VERTICAL);
        overlay.setGravity(Gravity.CENTER);
        overlay.setBackgroundColor(Color.parseColor("#041219"));
        overlay.setVisibility(View.GONE);
        overlay.setClickable(true);
        overlay.setFocusable(true);
        int pad = dpToPx(24);
        overlay.setPadding(pad, pad, pad, pad);

        ProgressBar spinner = new ProgressBar(this);
        spinner.setIndeterminate(true);
        if (spinner.getIndeterminateDrawable() != null) {
            spinner.getIndeterminateDrawable().setTint(Color.parseColor("#10B981"));
        }
        LinearLayout.LayoutParams spinnerLp = new LinearLayout.LayoutParams(dpToPx(44), dpToPx(44));
        spinnerLp.bottomMargin = dpToPx(16);
        overlay.addView(spinner, spinnerLp);

        TextView title = new TextView(this);
        title.setText("Hasib Learn");
        title.setTextColor(Color.parseColor("#FFFFFF"));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        title.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        titleLp.bottomMargin = dpToPx(8);
        overlay.addView(title, titleLp);

        TextView label = new TextView(this);
        label.setText("সার্ভারের সাথে সংযোগ স্থাপন করা হচ্ছে...");
        label.setTextColor(Color.parseColor("#A7F3D0"));
        label.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        label.setGravity(Gravity.CENTER);
        overlay.addView(label);

        ViewGroup.LayoutParams lp = new ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        );
        parent.addView(overlay, lp);

        this.reconnectingOverlay = overlay;
        this.reconnectingLabel = label;
    }

    private void showReconnectingOverlay(String message) {
        if (reconnectingOverlay == null) return;
        if (reconnectingLabel != null && message != null) {
            reconnectingLabel.setText(message);
        }
        reconnectingOverlay.setVisibility(View.VISIBLE);
    }

    private void hideReconnectingOverlay() {
        if (reconnectingOverlay != null) {
            reconnectingOverlay.setVisibility(View.GONE);
        }
    }

    private int dpToPx(int dp) {
        return Math.round(dp * getResources().getDisplayMetrics().density);
    }

    private boolean isNetworkAvailable() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            Network activeNetwork = cm.getActiveNetwork();
            if (activeNetwork == null) return false;
            NetworkCapabilities caps = cm.getNetworkCapabilities(activeNetwork);
            if (caps == null) return false;
            return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception ignored) {
            return true;
        }
    }

    private void cancelPendingRetry() {
        if (pendingRetryRunnable != null) {
            uiHandler.removeCallbacks(pendingRetryRunnable);
            pendingRetryRunnable = null;
        }
    }

    private class ResilientBridgeWebViewClient extends BridgeWebViewClient {
        ResilientBridgeWebViewClient(com.getcapacitor.Bridge bridge) {
            super(bridge);
        }

        private boolean isFacebookOAuthHost(String host) {
            if (host == null || host.isEmpty()) return false;
            return host.equals("facebook.com") || host.endsWith(".facebook.com");
        }

        private boolean isFirebaseAuthHandlerUrl(String host, String fullUrl) {
            if (host == null || fullUrl == null) return false;
            boolean isFirebaseHost = host.equals("hasiblearnbd.firebaseapp.com") || host.endsWith(".firebaseapp.com");
            return isFirebaseHost && fullUrl.contains("/__/auth/");
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = (request != null) ? request.getUrl() : null;
            if (uri == null) {
                return super.shouldOverrideUrlLoading(view, request);
            }

            String scheme = (uri.getScheme() != null) ? uri.getScheme().toLowerCase() : "";
            String host = (uri.getHost() != null) ? uri.getHost().toLowerCase() : "";
            String fullUrl = uri.toString();

            if (fullUrl.startsWith(LIVE_PRODUCTION_URL)) {
                isInFacebookOAuthFlow = false;
                return super.shouldOverrideUrlLoading(view, request);
            }

            boolean isFacebookUrl = isFacebookOAuthHost(host);
            boolean isFirebaseFacebookHandler =
                isFirebaseAuthHandlerUrl(host, fullUrl) &&
                (fullUrl.contains("providerId=facebook.com") || isInFacebookOAuthFlow);

            if (isFacebookUrl || isFirebaseFacebookHandler) {
                isInFacebookOAuthFlow = true;
                if ("https".equals(scheme) || "http".equals(scheme)) {
                    // Keep Facebook mobile web OAuth inside WebView instead of handing off to com.facebook.katana
                    return false;
                }
                return true;
            }

            if (
                isInFacebookOAuthFlow &&
                ("fb".equals(scheme) ||
                    "fbapi".equals(scheme) ||
                    "fbauth2".equals(scheme) ||
                    "fb-messenger".equals(scheme) ||
                    "intent".equals(scheme))
            ) {
                return true;
            }

            return super.shouldOverrideUrlLoading(view, request);
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            super.onPageStarted(view, url, favicon);
            if (url != null) {
                if (url.startsWith(LIVE_PRODUCTION_URL)) {
                    isInFacebookOAuthFlow = false;
                } else {
                    try {
                        Uri parsed = Uri.parse(url);
                        String host = (parsed.getHost() != null) ? parsed.getHost().toLowerCase() : "";
                        if (isFacebookOAuthHost(host) || (isFirebaseAuthHandlerUrl(host, url) && url.contains("providerId=facebook.com"))) {
                            isInFacebookOAuthFlow = true;
                        }
                    } catch (Exception ignored) {}
                }
            }
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            if (url != null && url.startsWith(LIVE_PRODUCTION_URL)) {
                isInFacebookOAuthFlow = false;
                transientRetryCount = 0;
                cancelPendingRetry();
                hideReconnectingOverlay();
            } else if (url != null && url.contains("offline.html")) {
                isInFacebookOAuthFlow = false;
                hideReconnectingOverlay();
            }
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            boolean isMain = request != null && request.isForMainFrame();
            String failingUrl = (request != null && request.getUrl() != null) ? request.getUrl().toString() : "";
            int errorCode = (error != null) ? error.getErrorCode() : 0;

            if (errorCode == ERROR_UNSUPPORTED_SCHEME && isInFacebookOAuthFlow) {
                return;
            }

            if (!isMain || !failingUrl.startsWith(LIVE_PRODUCTION_URL) || failingUrl.contains("offline.html") || errorCode == ERROR_UNSUPPORTED_SCHEME) {
                super.onReceivedError(view, request, error);
                return;
            }

            if (isNetworkAvailable() && transientRetryCount < MAX_SILENT_RETRIES) {
                transientRetryCount++;
                final int attempt = transientRetryCount;
                final long delayMs = (attempt == 1) ? 1200L : 2600L;

                showReconnectingOverlay(
                    attempt == 1
                        ? "সার্ভারের সাথে সংযোগ করা হচ্ছে... অনুগ্রহ করে অপেক্ষা করুন"
                        : "সার্ভার চালু হচ্ছে, পুনরায় চেষ্টা করা হচ্ছে..."
                );

                cancelPendingRetry();
                pendingRetryRunnable = () -> {
                    if (isFinishing() || isDestroyed()) return;
                    if (attempt >= 2) {
                        try {
                            view.clearCache(true);
                        } catch (Exception ignored) {}
                    }
                    String target = (failingUrl.startsWith(LIVE_PRODUCTION_URL))
                        ? failingUrl
                        : LIVE_PRODUCTION_URL;
                    view.loadUrl(target);
                };
                uiHandler.postDelayed(pendingRetryRunnable, delayMs);
                return;
            }

            hideReconnectingOverlay();
            super.onReceivedError(view, request, error);
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
            boolean isMain = request != null && request.isForMainFrame();
            String failingUrl = (request != null && request.getUrl() != null) ? request.getUrl().toString() : "";
            int statusCode = (errorResponse != null) ? errorResponse.getStatusCode() : 0;

            // Only intercept main-frame gateway/cold-start HTTP failures on live production host
            boolean isTransientGatewayError = statusCode == 500 || statusCode == 502 || statusCode == 503 || statusCode == 504 || (statusCode >= 520 && statusCode <= 526);
            if (!isMain || !failingUrl.startsWith(LIVE_PRODUCTION_URL) || failingUrl.contains("offline.html")) {
                return;
            }
            if (!isTransientGatewayError) {
                return;
            }

            if (transientRetryCount < MAX_SILENT_RETRIES) {
                transientRetryCount++;
                final int attempt = transientRetryCount;
                showReconnectingOverlay("মূল সার্ভার চালু হচ্ছে, স্বয়ংক্রিয়ভাবে প্রবেশ করবে...");
                cancelPendingRetry();
                pendingRetryRunnable = () -> {
                    if (isFinishing() || isDestroyed()) return;
                    if (attempt >= 2) {
                        try {
                            view.clearCache(true);
                        } catch (Exception ignored) {}
                    }
                    view.loadUrl(LIVE_PRODUCTION_URL);
                };
                uiHandler.postDelayed(pendingRetryRunnable, attempt == 1 ? 1800L : 3200L);
                return;
            }

            hideReconnectingOverlay();
            super.onReceivedHttpError(view, request, errorResponse);
        }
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
                if (!currentUrl.isEmpty() && !currentUrl.startsWith(LIVE_PRODUCTION_URL)) {
                    if (webView.canGoBack()) {
                        webView.goBack();
                    } else {
                        isInFacebookOAuthFlow = false;
                        webView.loadUrl(LIVE_PRODUCTION_URL);
                    }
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

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            String url = webView.getUrl();
            if (url != null && url.contains("offline.html") && isNetworkAvailable()) {
                webView.evaluateJavascript(
                    "if(typeof window.__hasibCheckAndReconnect==='function'){window.__hasibCheckAndReconnect();}",
                    null
                );
            }
        }
    }

    @Override
    public void onDestroy() {
        cancelPendingRetry();
        uiHandler.removeCallbacksAndMessages(null);
        super.onDestroy();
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
        public boolean isOnline() {
            return isNetworkAvailable();
        }

        @JavascriptInterface
        public boolean supportsInAppFacebookOAuth() {
            return true;
        }

        @JavascriptInterface
        public void clearWebCache(final String targetUrl) {
            runOnUiThread(() -> {
                transientRetryCount = 0;
                cancelPendingRetry();
                WebView webView = (bridge != null) ? bridge.getWebView() : null;
                if (webView == null) return;
                try {
                    webView.clearCache(true);
                    CookieManager.getInstance().flush();
                } catch (Exception ignored) {}
                if (targetUrl != null && (targetUrl.startsWith("https://") || targetUrl.startsWith("http://"))) {
                    webView.loadUrl(targetUrl);
                } else {
                    webView.loadUrl(LIVE_PRODUCTION_URL);
                }
            });
        }

        @JavascriptInterface
        public void openNetworkSettings() {
            runOnUiThread(() -> {
                try {
                    Intent intent;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        intent = new Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY);
                    } else {
                        intent = new Intent(Settings.ACTION_WIFI_SETTINGS);
                    }
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception e) {
                    try {
                        Intent fallback = new Intent(Settings.ACTION_SETTINGS);
                        fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(fallback);
                    } catch (Exception ignored) {}
                }
            });
        }

        @JavascriptInterface
        public void openInBrowser(final String targetUrl) {
            runOnUiThread(() -> {
                try {
                    String safeUrl = (targetUrl != null && targetUrl.startsWith("https://"))
                        ? targetUrl
                        : LIVE_PRODUCTION_URL;
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(safeUrl));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void openEmailApp() {
            runOnUiThread(() -> {
                try {
                    Intent emailIntent = Intent.makeMainSelectorActivity(
                        Intent.ACTION_MAIN,
                        Intent.CATEGORY_APP_EMAIL
                    );
                    emailIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    if (emailIntent.resolveActivity(getPackageManager()) != null) {
                        startActivity(emailIntent);
                        return;
                    }
                } catch (Exception ignored) {}

                String[] emailPackages = new String[] {
                    "com.google.android.gm",
                    "com.microsoft.office.outlook",
                    "com.yahoo.mobile.client.android.mail",
                    "com.samsung.android.email.provider",
                    "com.coloros.mail",
                    "com.heytap.mail",
                    "com.oppo.mail",
                    "com.miui.email",
                    "com.android.email"
                };
                for (String pkg : emailPackages) {
                    try {
                        Intent launchIntent = getPackageManager().getLaunchIntentForPackage(pkg);
                        if (launchIntent != null) {
                            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(launchIntent);
                            return;
                        }
                    } catch (Exception ignored) {}
                }

                try {
                    Intent fallbackMailto = new Intent(Intent.ACTION_VIEW, Uri.parse("mailto:"));
                    fallbackMailto.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(fallbackMailto);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void openSmsApp() {
            runOnUiThread(() -> {
                try {
                    Intent smsIntent = Intent.makeMainSelectorActivity(
                        Intent.ACTION_MAIN,
                        Intent.CATEGORY_APP_MESSAGING
                    );
                    smsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    if (smsIntent.resolveActivity(getPackageManager()) != null) {
                        startActivity(smsIntent);
                        return;
                    }
                } catch (Exception ignored) {}

                try {
                    Intent fallbackSms = new Intent(Intent.ACTION_VIEW, Uri.parse("sms:"));
                    fallbackSms.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(fallbackSms);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            runOnUiThread(() -> requestPostNotificationsPermissionIfNeeded());
        }

        @JavascriptInterface
        public boolean areNotificationsEnabled() {
            return hasPostNotificationPermission();
        }

        @JavascriptInterface
        public void showNotification(final String title, final String body, final String tag) {
            runOnUiThread(() -> postNativeOtpNotification(title, body, tag, "Open Inbox", ""));
        }

        @JavascriptInterface
        public void showNotificationWithAction(
            final String title,
            final String body,
            final String tag,
            final String actionLabel,
            final String inboxUrl
        ) {
            runOnUiThread(() -> postNativeOtpNotification(title, body, tag, actionLabel, inboxUrl));
        }
    }

    private void ensureOtpNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm == null) return;
                NotificationChannel channel = new NotificationChannel(
                    OTP_NOTIFICATION_CHANNEL_ID,
                    OTP_NOTIFICATION_CHANNEL_NAME,
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Verification OTP delivery notifications shown outside the app");
                channel.enableVibration(true);
                channel.setVibrationPattern(new long[] { 0, 120, 60, 120 });
                channel.enableLights(true);
                channel.setLightColor(Color.parseColor("#10B981"));
                channel.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
                channel.setShowBadge(true);
                nm.createNotificationChannel(channel);
            } catch (Exception ignored) {}
        }
    }

    private boolean hasPostNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                return false;
            }
        }
        try {
            return NotificationManagerCompat.from(this).areNotificationsEnabled();
        } catch (Exception ignored) {
            return true;
        }
    }

    private void requestPostNotificationsPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                    this,
                    new String[] { Manifest.permission.POST_NOTIFICATIONS },
                    REQ_POST_NOTIFICATIONS
                );
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_POST_NOTIFICATIONS
            && grantResults != null
            && grantResults.length > 0
            && grantResults[0] == PackageManager.PERMISSION_GRANTED
            && pendingNotifTitle != null) {
            String t = pendingNotifTitle;
            String b = pendingNotifBody;
            String tg = pendingNotifTag;
            String al = pendingNotifActionLabel;
            String url = pendingNotifInboxUrl;
            pendingNotifTitle = null;
            pendingNotifBody = null;
            pendingNotifTag = null;
            pendingNotifActionLabel = null;
            pendingNotifInboxUrl = null;
            postNativeOtpNotification(t, b, tg, al, url);
        }
    }

    private Intent resolveExternalInboxIntent(String inboxUrl) {
        if (inboxUrl != null && inboxUrl.startsWith("sms:")) {
            Intent smsMain = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_MESSAGING);
            smsMain.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (smsMain.resolveActivity(getPackageManager()) != null) {
                return smsMain;
            }
            Intent smsView = new Intent(Intent.ACTION_VIEW, Uri.parse("sms:"));
            smsView.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            return smsView;
        }

        Intent emailMain = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_EMAIL);
        emailMain.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (emailMain.resolveActivity(getPackageManager()) != null) {
            return emailMain;
        }

        String[] emailPackages = new String[] {
            "com.google.android.gm",
            "com.microsoft.office.outlook",
            "com.yahoo.mobile.client.android.mail",
            "com.samsung.android.email.provider",
            "com.coloros.mail",
            "com.heytap.mail",
            "com.oppo.mail",
            "com.miui.email",
            "com.android.email"
        };
        for (String pkg : emailPackages) {
            try {
                Intent launchIntent = getPackageManager().getLaunchIntentForPackage(pkg);
                if (launchIntent != null) {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    return launchIntent;
                }
            } catch (Exception ignored) {}
        }

        try {
            Intent mailtoIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("mailto:"));
            mailtoIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (mailtoIntent.resolveActivity(getPackageManager()) != null) {
                return mailtoIntent;
            }
        } catch (Exception ignored) {}

        if (inboxUrl != null && (inboxUrl.startsWith("https://") || inboxUrl.startsWith("http://"))) {
            Intent webIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(inboxUrl));
            webIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            return webIntent;
        }
        return null;
    }

    private void postNativeOtpNotification(
        String rawTitle,
        String rawBody,
        String rawTag,
        String rawActionLabel,
        String rawInboxUrl
    ) {
        ensureOtpNotificationChannel();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
            && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            pendingNotifTitle = rawTitle;
            pendingNotifBody = rawBody;
            pendingNotifTag = rawTag;
            pendingNotifActionLabel = rawActionLabel;
            pendingNotifInboxUrl = rawInboxUrl;
            requestPostNotificationsPermissionIfNeeded();
            return;
        }

        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            String safeTitle = (rawTitle != null && !rawTitle.trim().isEmpty())
                ? rawTitle.trim()
                : "Verification OTP Sent to Your Email";
            String safeBody = (rawBody != null && !rawBody.trim().isEmpty())
                ? rawBody.trim()
                : "Check your Email Inbox or Spam folder for your 6-digit verification code.";
            String safeTag = (rawTag != null && !rawTag.trim().isEmpty())
                ? rawTag.trim()
                : "hasiblearn-otp";
            String safeActionLabel = (rawActionLabel != null && !rawActionLabel.trim().isEmpty())
                ? rawActionLabel.trim()
                : "Open Inbox";

            Intent launchAppIntent = new Intent(this, MainActivity.class);
            launchAppIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent openAppPendingIntent = PendingIntent.getActivity(this, 2001, launchAppIntent, flags);

            Intent inboxIntent = resolveExternalInboxIntent(rawInboxUrl);
            PendingIntent inboxPendingIntent = null;
            if (inboxIntent != null) {
                inboxPendingIntent = PendingIntent.getActivity(this, 2002, inboxIntent, flags);
            }

            NotificationCompat.Builder builder = new NotificationCompat.Builder(this, OTP_NOTIFICATION_CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher_round)
                .setColor(Color.parseColor("#059669"))
                .setContentTitle(safeTitle)
                .setContentText(safeBody)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(safeBody))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setVibrate(new long[] { 0, 120, 60, 120 })
                .setAutoCancel(true)
                .setWhen(System.currentTimeMillis())
                .setShowWhen(true)
                .setContentIntent(inboxPendingIntent != null ? inboxPendingIntent : openAppPendingIntent);

            try {
                Bitmap largeIcon = BitmapFactory.decodeResource(getResources(), R.mipmap.ic_launcher);
                if (largeIcon != null) {
                    builder.setLargeIcon(largeIcon);
                }
            } catch (Exception ignored) {}

            if (inboxPendingIntent != null) {
                builder.addAction(0, safeActionLabel, inboxPendingIntent);
                builder.addAction(0, "Enter OTP", openAppPendingIntent);
            }

            int notifId = Math.abs(safeTag.hashCode());
            if (notifId == 0) notifId = 9001;
            nm.notify(safeTag, notifId, builder.build());
        } catch (Exception ignored) {}
    }
}
