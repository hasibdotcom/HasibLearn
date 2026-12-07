import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hasiblearn.ai',
  appName: 'Hasib Learn',
  webDir: 'dist',
  server: {
    url: 'https://hasiblearn.onrender.com',
    androidScheme: 'https',
    cleartext: false,
    errorPath: 'offline.html'
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: process.env.CAP_DEBUG === 'true'
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'disable',
      style: 'DARK'
    },
    SplashScreen: {
      launchShowDuration: 400,
      launchAutoHide: true,
      backgroundColor: '#030711',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false
    }
  }
};

export default config;
