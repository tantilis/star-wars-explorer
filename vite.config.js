
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// One config for the dev server, the production build and Vitest.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // `@/` always means `src/`, so imports don't depend on file depth.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // 0.0.0.0 so CodeSandbox (and other containers) can reach the dev server.
    host: '0.0.0.0',
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['test/setup.js'],
    include: ['src/**/*.test.{js,jsx}', 'test/**/*.test.{js,jsx}'],
    exclude: ['e2e/**', 'node_modules/**'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/**/*.test.{js,jsx}', 'src/main.jsx', 'src/components/ui/**'],
      reporter: ['text-summary', 'text', 'html'],
    },
  },
})
