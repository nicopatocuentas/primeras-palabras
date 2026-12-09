import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 800 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['credits.json', 'icons/*.png'],
      manifest: {
        name: 'Primeras palabras',
        short_name: 'Palabras',
        description: 'Juegos para estimular el lenguaje de niños pequeños, siempre con un adulto al lado. Sin anuncios; fotos y voces solo en este dispositivo.',
        lang: 'es-CL',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#FFF0F6',
        theme_color: '#FF8FC3',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,json,webmanifest,woff2,mp3}'],
        navigateFallback: 'index.html'
      }
    })
  ]
});
