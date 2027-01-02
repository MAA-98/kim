import { fileURLToPath } from 'node:url'
import { electrobunViteAliases } from '../desktop/.hutch/devkit/api/config/electrobun-vite.ts'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  resolve: {
    alias: electrobunViteAliases(
      fileURLToPath(new URL('../desktop/.hutch/devkit', import.meta.url)),
    ),
  },
})
