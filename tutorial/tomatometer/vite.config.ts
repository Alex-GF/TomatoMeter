import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Prepare the SDK before F1 adds its first runtime import, avoiding a mid-exercise reload.
  optimizeDeps: { include: ['space-react-client'] },
  publicDir: 'public',
  server: {
    host: true,
    port: 5401,
    strictPort: true,
    // Docker bind mounts do not always propagate file events: poll inside the lab.
    watch: { usePolling: process.env.CHOKIDAR_USEPOLLING === 'true' },
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
});
