import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/**
 * Content-Security-Policy for the production build, as a <meta> tag (a static
 * host such as CodeSandbox or Static Web Apps can't always set headers). The
 * dev server is left without it because Vite's hot reload injects an inline
 * script. Headers a <meta> CSP can't express (frame-ancestors, HSTS) belong on
 * the host — see the README's Security section.
 */
function contentSecurityPolicy(mode) {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  // Application Insights endpoints are allowed only when telemetry is configured.
  const telemetry = env.VITE_APPINSIGHTS_CONNECTION_STRING
    ? ' https://*.in.applicationinsights.azure.com https://dc.services.visualstudio.com'
    : ''
  const policy = [
    "default-src 'self'",
    `connect-src 'self' https://swapi.info${telemetry}`,
    "img-src 'self' data:",
    "font-src 'self' data:", // small font files are inlined by the build
    "style-src 'self' 'unsafe-inline'", // Radix positions popovers with inline styles
    "script-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      },
      {
        tag: 'meta',
        attrs: { name: 'referrer', content: 'no-referrer' },
        injectTo: 'head-prepend',
      },
    ],
  }
}

// One config for the dev server, the production build and Vitest.
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), contentSecurityPolicy(mode)],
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
      reporter: ['text-summary', 'html', 'cobertura', 'lcov'],
    },
  },
}))
