const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const INDEX_PAGE = path.join(__dirname, 'index.html');
const ABOUT_PAGE = path.join(__dirname, 'public', 'assets', 'aistudio', 'FVK_Cult___About_Us_035b9b3d.html');
const BRAND_DEALS_PAGE = path.join(__dirname, 'public', 'assets', 'aistudio', 'Brand_Deals___Lipstick_Scroll_6c4fe598.html');

function getSafeOrigin(req) {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(configured)) {
    return configured;
  }
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  const proto = forwardedProto === 'https' || forwardedProto === 'http' ? forwardedProto : (req.protocol || 'https');
  const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim();
  if (/^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost)) {
    return `${proto}://${rawHost}`;
  }
  return '';
}

function escapeAttr(val) {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectAbsoluteSeo(html, origin, overrides = {}) {
  let out = html;
  if (overrides.title) {
    const safeTitle = escapeAttr(overrides.title);
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
    out = out.replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/i, `$1${safeTitle}$2`);
    out = out.replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/i, `$1${safeTitle}$2`);
  }
  if (overrides.description) {
    const safeDesc = escapeAttr(overrides.description);
    out = out.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/i, `$1${safeDesc}$2`);
    out = out.replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/i, `$1${safeDesc}$2`);
    out = out.replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/i, `$1${safeDesc}$2`);
  }
  if (overrides.canonicalPath) {
    out = out.replace(/(<link\s+rel="canonical"[^>]*\shref=")[^"]*(")/i, `$1${overrides.canonicalPath}$2`);
    out = out.replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/i, `$1${overrides.canonicalPath}$2`);
  }
  if (overrides.imagePath) {
    out = out.replace(/(<meta\s+property="og:image"\s+content=")[^"]*(")/i, `$1${overrides.imagePath}$2`);
    out = out.replace(/(<meta\s+name="twitter:image"\s+content=")[^"]*(")/i, `$1${overrides.imagePath}$2`);
    if (overrides.imageWidth) {
      out = out.replace(/(<meta\s+property="og:image:width"\s+content=")[^"]*(")/i, `$1${overrides.imageWidth}$2`);
    }
    if (overrides.imageHeight) {
      out = out.replace(/(<meta\s+property="og:image:height"\s+content=")[^"]*(")/i, `$1${overrides.imageHeight}$2`);
    }
    if (overrides.imageAlt) {
      const safeAlt = escapeAttr(overrides.imageAlt);
      out = out.replace(/(<meta\s+property="og:image:alt"\s+content=")[^"]*(")/i, `$1${safeAlt}$2`);
      out = out.replace(/(<meta\s+name="twitter:image:alt"\s+content=")[^"]*(")/i, `$1${safeAlt}$2`);
    }
  }
  if (origin) {
    out = out
      .replace(/(<link\s+rel="canonical"[^>]*\shref=")\/([^"]*")/gi, `$1${origin}/$2`)
      .replace(/(<meta\s+property="og:(?:url|image)"\s+content=")\/([^"]*")/gi, `$1${origin}/$2`)
      .replace(/(<meta\s+name="twitter:image"\s+content=")\/([^"]*")/gi, `$1${origin}/$2`)
      .replace(/("(?:@id|url|logo|image|item)"\s*:\s*")\/([^"]*")/g, `$1${origin}/$2`)
      .replace(/"\/src\/assets\/images\//g, `"${origin}/src/assets/images/`);
  }
  return out;
}

function sendSeoHtml(res, filePath, req, overrides = {}) {
  fs.readFile(filePath, 'utf8', (err, html) => {
    if (err) return res.status(404).end();
    const origin = getSafeOrigin(req);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Vary', 'Host');
    res.send(injectAbsoluteSeo(html, origin, overrides));
  });
}

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/robots.txt', (req, res) => {
  const origin = getSafeOrigin(req);
  const sitemapLine = origin ? `${origin}/sitemap.xml` : '/sitemap.xml';
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${sitemapLine}\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const origin = getSafeOrigin(req);
  const base = origin || '';
  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${base}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${base}/src/assets/images/hero_coke_table_wide_1796999298821.jpg</image:loc>
      <image:title>fvk.cult studio hero</image:title>
    </image:image>
  </url>
  <url>
    <loc>${base}/events</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
    <image:image>
      <image:loc>${base}/src/assets/images/santa_senorita_banner.jpg</image:loc>
      <image:title>SANTA AND SENORITA - CHRISTMAS HOUSE PARTY BY BINGOZ</image:title>
    </image:image>
  </url>
  <url>
    <loc>${base}/about</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${base}/brand-deals</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(xml);
});

app.get(['/', '/index.html'], (req, res) => {
  sendSeoHtml(res, INDEX_PAGE, req, { canonicalPath: '/' });
});

app.get(['/events', '/events.html'], (req, res) => {
  sendSeoHtml(res, INDEX_PAGE, req, {
    title: 'Santa & Senorita Christmas House Party | fvk.cult',
    description: 'Book passes for Santa & Senorita Christmas House Party by Bingoz at THE APT, Dhakoli on 24 Dec from 6 PM. Limited 82-guest BYOB terrace party from ₹1200.',
    canonicalPath: '/events',
    imagePath: '/src/assets/images/santa_senorita_banner.jpg',
    imageWidth: '1400',
    imageHeight: '1869',
    imageAlt: 'Bingoz Presents Santa & Senorita - Christmas House Party at THE APT, Dhakoli'
  });
});

app.get(['/about', '/about.html'], (req, res) => {
  sendSeoHtml(res, ABOUT_PAGE, req, { canonicalPath: '/about' });
});

app.get(['/brand-deals', '/brand-deals.html'], (req, res) => {
  sendSeoHtml(res, BRAND_DEALS_PAGE, req, { canonicalPath: '/brand-deals' });
});

app.use(express.static(__dirname, { index: false }));
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

app.use((req, res) => {
  if (path.extname(req.path)) {
    return res.status(404).end();
  }
  sendSeoHtml(res, INDEX_PAGE, req, { canonicalPath: '/' });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

module.exports = app;
