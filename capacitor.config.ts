import type { CapacitorConfig } from '@capacitor/cli';

/** Set to a Vite address to see changes in the app as they are saved: see tools/phone. */
const live = process.env.HIKE_LIVE;

const config: CapacitorConfig = {
  appId: 'com.hatrigt.hike',
  appName: 'Hike',
  webDir: 'dist-phone',
  backgroundColor: '#ffffff',
  zoomEnabled: false,
  ...(live && { server: { url: live, cleartext: true } }),
  ios: { contentInset: 'never', scheme: 'Hike' },
  plugins: {
    SystemBars: { insetsHandling: 'native', initialViewportFitValueHint: 'cover' },
    SplashScreen: { launchAutoHide: false, launchFadeOutDuration: 180 },
    Keyboard: { resize: 'native' },
    LocalNotifications: { smallIcon: 'ic_note', iconColor: '#00A8FF' },
    // The open app shows its own messages.
    PushNotifications: { presentationOptions: [] },
    // Hike only adds to its own album, which needs no permission. The other mode wants to see every photo on the phone.
    Media: { androidGalleryMode: false },
  },
};

export default config;
