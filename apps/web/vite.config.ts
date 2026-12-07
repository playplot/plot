// Two builds from one source:
//   vite build                 → dist/        the hosted app (real URLs, installable PWA, Claude through /api)
//   vite build --mode offline  → dist/PLOT.html   one self-contained file: no network, scripted replies
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from 'vite-plugin-pwa';
import { mkdirSync, renameSync, rmSync } from 'node:fs';

export default defineConfig(({ mode }) => {
  const offline = mode === 'offline';
  return {
    base: './',
    define: {
      'import.meta.env.OFFLINE': JSON.stringify(offline),
      // PLOT_PHOTOS=1 (the GitHub Pages build): the offline file shows real Commons photos when opened from a web address.
      'import.meta.env.PHOTOS': JSON.stringify(!!process.env.PLOT_PHOTOS),
    },
    // 127.0.0.1:4317 is the same origin the old build used, so existing saves load.
    server: { host: '127.0.0.1', port: 4317, strictPort: true, proxy: { '/api': 'http://127.0.0.1:4318' } },
    build: offline ? { outDir: 'dist-offline', emptyOutDir: true, assetsInlineLimit: Infinity } : { outDir: 'dist', emptyOutDir: true },
    plugins: [
      react(),
      offline
        ? [
            viteSingleFile(),
            {
              name: 'alter-offline-name',
              closeBundle: () => {
                mkdirSync('dist', { recursive: true }); // dist/ is missing when only the offline file is built
                renameSync('dist-offline/index.html', 'dist/PLOT.html');
                rmSync('dist-offline', { recursive: true });
              },
            },
          ]
        : VitePWA({
            registerType: 'autoUpdate',
            manifest: {
              name: 'PLOT',
              short_name: 'PLOT',
              description: 'Live another life.',
              start_url: './',
              display: 'standalone',
              background_color: '#000000',
              theme_color: '#000000',
              icons: [
                { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
              ],
            },
            workbox: {
              navigateFallbackDenylist: [/^\/api\//],
              runtimeCaching: [{ urlPattern: /^https:\/\/commons\.wikimedia\.org\//, handler: 'CacheFirst', options: { cacheName: 'photos', expiration: { maxEntries: 300 } } }],
            },
          }),
    ],
  };
});
