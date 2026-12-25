import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { VitePWA } from 'vite-plugin-pwa'
import { VitePluginRadar } from 'vite-plugin-radar'
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import pages from './src/core/page'

const SITE_URL = 'https://www.code-amienois.app'
const APP_NAME = 'Code Amiénois'

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Les aperçus de lien (Discord, Messenger, WhatsApp…) n'exécutent pas le JS :
// chaque page (hors accueil, servi par index.html) reçoit son propre index.html avec titre et description dans le <head>
function pageMetaPlugin(): Plugin {
  let outDir = 'dist'
  return {
    name: 'page-meta',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    writeBundle() {
      const template = readFileSync(resolve(outDir, 'index.html'), 'utf-8')
      // Azure ne sert /page/index.html pour /page que via une réécriture déclarée
      const azureRoutes = new Set<string>(JSON.parse(readFileSync('staticwebapp.config.json', 'utf-8'))
        .routes.map((route: { route: string }) => route.route))
      for (const page of Object.values(pages)) {
        if (!('description' in page) || page.url === pages.code.url) continue
        if (!azureRoutes.has(page.url)) {
          this.warn(`${page.url} : réécriture absente de staticwebapp.config.json`)
        }
        const title = escapeHtml(`${page.name} · ${APP_NAME}`)
        const description = escapeHtml(page.description)
        const url = `${SITE_URL}${page.url}`
        const html = template
          .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
          .replace(/(<meta\s+(?:name|property)="(?:og:|twitter:)?title"\s+content=")[^"]*/g, `$1${title}`)
          .replace(/(<meta\s+(?:name|property)="(?:og:|twitter:)?description"\s+content=")[^"]*/g, `$1${description}`)
          .replace(/(<meta\s+property="og:url"\s+content=")[^"]*/, `$1${url}`)
        const dir = resolve(outDir, page.url.slice(1))
        mkdirSync(dir, { recursive: true })
        writeFileSync(resolve(dir, 'index.html'), html)
      }
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    port: 8080
  },
  build: {
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      }
    }
  },
  plugins: [
    vue(),
    vuetify({ autoImport: true }),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      workbox: {
        globPatterns: ['**/*.{js,css,sass,html,ico,png,svg,webp,jpeg,JPG,jpg,woff2,woff,mp3,json}'],
        // Tissus et écussons de la faluche 3D : chargés à la demande, voir « modeles-3d »
        globIgnores: ['**/node_modules/**/*', 'models/**', 'images/ecussons/*.webp'],
        // La police des icônes (@mdi/font) est appelée en « .woff2?v=7.4.47 » : sans ignorer ce « v »,
        // le précache ne la reconnaît pas et les icônes deviennent des carrés hors ligne
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^v$/],
        // Tuiles de la carte des apérals : celles déjà vues restent disponibles hors ligne
        runtimeCaching: [
          // Faluche 3D (plus de 2 Mo) : gardée hors ligne après la première visite de la page, pas pour tout le monde
          {
            urlPattern: /\/(models|images\/ecussons)\/.*\.(glb|webp)$/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'modeles-3d', cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: /^https:\/\/tile\.openstreetmap\.org\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'osm-tiles',
              expiration: { maxEntries: 500, maxAgeSeconds: 30 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
      manifest: {
        "short_name": "Code Amiénois",
        "name": "Code de la Faluche Amiénoise",
        "description": "Code de la Faluche Amiénoise",
        "start_url": "/",
        "display": "standalone",
        "icons": [
          {
            "src": "/icons-512.png",
            "type": "image/png",
            "sizes": "512x512",
            "purpose": "any maskable",
          },
          {
            "src": "/icons-192.png",
            "type": "image/png",
            "sizes": "192x192"
          },
          {
            "src": "/icons-128.png",
            "type": "image/png",
            "sizes": "128x128"
          },
          {
            "src": "favicon.ico",
            "sizes": "64x64 32x32 24x24 16x16",
            "type": "image/x-icon",
            "purpose": "any"
          },
        ],
        "theme_color": "#121212",
        "background_color": "#ffffff"
      },
      devOptions: {
        enabled: true
      }
    }),
    VitePluginRadar({
      // Google Analytics tag injection
      analytics: {
        id: 'G-XPELB5DRNK',
      },
    }),
    ViteImageOptimizer(),
    pageMetaPlugin(),
  ],
})
