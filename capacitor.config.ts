import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jorgebarrera.solverx',
  appName: 'SolverX',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#141416',
    allowMixedContent: false,
  },
};

export default config;
