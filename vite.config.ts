import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
    base: '/apps/studio/',
    plugins: [
        react(),
        tailwindcss(),
        {
            name: 'elfas-widget-manifest',
            generateBundle() {
                this.emitFile({
                    type: 'asset',
                    fileName: 'widget.json',
                    source: JSON.stringify(
                        {
                            schema_version: 1,
                            slug: 'studio',
                            mount: '/apps/studio/',
                            entry: 'index.html',
                            api: 'elfas-platform-v1',
                        },
                        null,
                        2,
                    ),
                })
            },
        },
    ],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
        proxy: {
            '/studio': { target: 'http://127.0.0.1:8080', changeOrigin: false },
            '/lab': { target: 'http://127.0.0.1:8080', changeOrigin: false },
        },
    },
})
