import { defineConfig } from 'vite'

export default defineConfig({
  base: '/',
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
