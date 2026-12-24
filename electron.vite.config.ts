import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

const cjs = { output: { format: 'cjs' as const } }

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    resolve: { alias: { '@main': resolve('src/main'), '@shared': resolve('src/shared') } },
    build: { outDir: 'out/main', sourcemap: true, rollupOptions: cjs }
  },
  preload: {
    // Sandboxed preload scripts must be CommonJS.
    plugins: [externalizeDepsPlugin()],
    resolve: { alias: { '@shared': resolve('src/shared') } },
    build: { outDir: 'out/preload', sourcemap: true, rollupOptions: cjs }
  },
  renderer: {
    root: resolve('src/renderer'),
    resolve: { alias: { '@renderer': resolve('src/renderer/src'), '@shared': resolve('src/shared') } },
    plugins: [react()],
    build: { outDir: resolve('out/renderer'), emptyOutDir: true }
  }
})
