import type { CapacitorConfig } from '@capacitor/cli';

/** App Store / Google Play builds. The web app (dist) is bundled inside the app; data comes from Supabase. */
const config: CapacitorConfig = {
  appId: 'com.patricksimiglai.app',
  appName: 'Patrick Simiglai',
  webDir: 'dist',
  backgroundColor: '#12264a',
  ios: { contentInset: 'never' },
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchAutoHide: false, backgroundColor: '#12264a', showSpinner: false },
    Keyboard: { resizeOnFullScreen: true },
  },
};

export default config;
