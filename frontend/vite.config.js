import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const publicRoutes = [
  '/', '/about', '/skills', '/education', '/experience',
  '/projects', '/library', '/services', '/contact',
]

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const siteUrl = (env.VITE_SITE_URL || '').replace(/\/$/, '')
  let publicOrigin = ''
  try {
    const parsed = new URL(siteUrl)
    if (parsed.protocol === 'https:') publicOrigin = parsed.origin
  } catch {
    // A valid public HTTPS URL is required before publishing canonical URLs or a sitemap.
  }

  return {
    plugins: [
      react(),
      {
        name: 'portfolio-seo-files',
        closeBundle() {
          const dist = resolve(process.cwd(), 'dist')
          const sitemapLine = publicOrigin ? `Sitemap: ${publicOrigin}/sitemap.xml\n` : ''
          writeFileSync(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\n${sitemapLine}`)

          if (!publicOrigin) {
            console.warn('A valid HTTPS VITE_SITE_URL is required; sitemap.xml was not generated.')
            return
          }

          const entries = publicRoutes.map((route) => `  <url><loc>${publicOrigin}${route}</loc></url>`).join('\n')
          writeFileSync(resolve(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`)
        },
      },
    ],
  }
})
