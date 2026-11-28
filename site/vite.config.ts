/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * The deployed address for the link-preview tags in index.html (%SITE_URL%): SITE_URL if set, else the Vercel
 * production domain, else nothing (the tags fall back to site-relative paths, e.g. in local builds).
 */
const siteUrl = (): string => {
  const url = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
  return url.replace(/\/$/, '')
}

const siteUrlPlugin = (): Plugin => ({
  name: 'site-url',
  transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl()),
})

export default defineConfig({
  plugins: [react(), siteUrlPlugin()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
