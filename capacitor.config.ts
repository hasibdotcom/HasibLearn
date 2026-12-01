import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hasiblearn.ai',
  appName: 'HasibLearn',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: process.env.CAP_ALLOW_CLEARTEXT === 'true'
  },
  android: {
    allowMixedContent: process.env.CAP_ALLOW_MIXED_CONTENT === 'true',
    captureInput: true,
    webContentsDebuggingEnabled: process.env.CAP_DEBUG === 'true'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 400,
      launchAutoHide: true,
      backgroundColor: "#030711",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true
    }
  }
};

export default config;
