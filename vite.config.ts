import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base keeps the built app portable (Netlify, GitHub Pages subpaths, APK).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // The web app registers the worker from UpdateBanner. The native WebView
      // must never register one, so automatic injection stays off.
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        id: '/?source=pwa',
        name: 'PixelYear — Year in Pixels',
        short_name: 'PixelYear',
        description: 'A calm, private, offline-first year in pixels mood and habit tracker.',
        lang: 'en',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        display_override: ['standalone'],
        orientation: 'portrait-primary',
        background_color: '#F6F6FA',
        theme_color: '#F6F6FA',
        categories: ['lifestyle', 'productivity', 'health'],
        icons: [
          { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: './icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: './icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Log today', short_name: 'Log today', url: './#/', icons: [{ src: './icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Insights', short_name: 'Insights', url: './#/stats', icons: [{ src: './icons/icon-192.png', sizes: '192x192' }] },
        ],
        screenshots: [
          {
            src: './screenshots/narrow-1.png',
            sizes: '540x720',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Year in pixels home screen',
          },
          {
            src: './screenshots/narrow-2.png',
            sizes: '540x720',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Insights and streaks',
          },
          {
            src: './screenshots/narrow-3.png',
            sizes: '540x720',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Your logs',
          },
          {
            src: './screenshots/wide-1.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Insights on a larger screen',
          },
          {
            src: './screenshots/wide-2.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'A full year of colour',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2,ttf,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
});
