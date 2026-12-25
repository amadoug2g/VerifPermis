import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { openScenarios } from './scripts/open-scenarios.mjs'

const photos = fileURLToPath(new URL('./public/photos', import.meta.url))

export default defineConfig({
  define: { __PHOTOS__: JSON.stringify(existsSync(photos) ? readdirSync(photos) : []) },
  base: '/',
  plugins: [openScenarios()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    // Worktrees under .claude/ hold copies of the tests.
    exclude: ['**/node_modules/**', '**/.git/**', '.claude/**'],
  },
  server: {
    port: 3000,
    open: true,
  },
})
