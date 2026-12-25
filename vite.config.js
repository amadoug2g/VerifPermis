import { defineConfig } from 'vite'
import { openScenarios } from './scripts/open-scenarios.mjs'

export default defineConfig({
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
