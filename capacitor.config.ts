import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor wraps the built web app (dist/) as native Android and iOS apps.
 * Change appId before publishing to a store - it must be unique to you.
 */
const config: CapacitorConfig = {
  appId: "com.cityroute.app",
  appName: "CityRoute",
  webDir: "dist",
  backgroundColor: "#07090e",
  android: {
    backgroundColor: "#07090e",
  },
  ios: {
    backgroundColor: "#07090e",
    contentInset: "never",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      launchAutoHide: true,
      backgroundColor: "#07090e",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#07090e",
      overlaysWebView: false,
    },
  },
};

export default config;
