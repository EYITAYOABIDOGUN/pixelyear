import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pixelyear.app',
  appName: 'PixelYear',
  webDir: 'dist',
  backgroundColor: '#F6F6FA',
  android: {
    backgroundColor: '#F6F6FA',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_pixelyear',
      iconColor: '#6E63EF',
    },
  },
};

export default config;
