import { mkdir, writeFile } from 'node:fs/promises'

const origin = (process.env.VITE_PUBLIC_SITE_URL || '').replace(/\/$/, '')
await mkdir('public', { recursive: true })

const robots = ['User-agent: *', 'Allow: /', 'Disallow: /api/', 'Disallow: /admin', 'Disallow: /auth/']
if (origin) robots.push(`Sitemap: ${origin}/sitemap.xml`)
await writeFile('public/robots.txt', `${robots.join('\n')}\n`)

if (origin) {
  const routes = ['/', '/catalogue', '/a-propos', '/contact', '/faq', '/cgv', '/confidentialite', '/retours']
  const urls = routes.map(route => `  <url><loc>${origin}${route}</loc></url>`).join('\n')
  await writeFile('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
} else {
  try { await import('node:fs/promises').then(({ unlink }) => unlink('public/sitemap.xml')) } catch {}
}
