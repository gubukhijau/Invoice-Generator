// Configuration ready for exporting this web app into a native Android APK
// using Capacitor + Android Studio (with native Google AdMob support).
const capacitorConfig = {
  appId: 'id.invoicegenerator.app',
  appName: 'Invoice Generator',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#0f172a',
      showSpinner: false,
    },
    AdMob: {
      requestTrackingAuthorization: false,
    },
  },
};

export default capacitorConfig;
