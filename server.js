const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const SITE_ORIGIN = 'https://fvkcult.store';
const INDEX_PAGE = path.join(__dirname, 'index.html');
const ABOUT_PAGE = path.join(__dirname, 'public', 'assets', 'aistudio', 'FVK_Cult___About_Us_035b9b3d.html');
const BRAND_DEALS_PAGE = path.join(__dirname, 'public', 'assets', 'aistudio', 'Brand_Deals___Lipstick_Scroll_6c4fe598.html');
const EVENT_SANTA_PAGE = path.join(__dirname, 'public', 'events', 'santa-and-senorita-chandigarh.html');
const CITY_CHD_PAGE = path.join(__dirname, 'public', 'events', 'chandigarh.html');
const CITY_DEL_PAGE = path.join(__dirname, 'public', 'events', 'delhi.html');

function escapeAttr(val) {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectAbsoluteSeo(html, overrides = {}) {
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
    const fullUrl = `${SITE_ORIGIN}${overrides.canonicalPath}`;
    out = out.replace(/(<link\s+rel="canonical"[^>]*\shref=")[^"]*(")/i, `$1${fullUrl}$2`);
    out = out.replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/i, `$1${fullUrl}$2`);
  }
  if (overrides.imagePath) {
    const fullImg = `${SITE_ORIGIN}${overrides.imagePath}`;
    out = out.replace(/(<meta\s+property="og:image"\s+content=")[^"]*(")/i, `$1${fullImg}$2`);
    out = out.replace(/(<meta\s+name="twitter:image"\s+content=")[^"]*(")/i, `$1${fullImg}$2`);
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
  return out;
}

function sendSeoHtml(res, filePath, overrides = {}) {
  fs.readFile(filePath, 'utf8', (err, html) => {
    if (err) return res.status(404).end();
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
    res.send(injectAbsoluteSeo(html, overrides));
  });
}

app.disable('x-powered-by');
app.use((req, res, next) => {
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim().toLowerCase();
  if (host === 'www.fvkcult.store') {
    return res.redirect(301, `${SITE_ORIGIN}${req.originalUrl}`);
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/robots.txt', (req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE_ORIGIN}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${SITE_ORIGIN}/src/assets/images/hero_coke_table_wide_1796999298821.jpg</image:loc>
      <image:title>fvk.cult studio hero</image:title>
    </image:image>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/events</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
    <image:image>
      <image:loc>${SITE_ORIGIN}/src/assets/images/santa_senorita_banner.jpg</image:loc>
      <image:title>SANTA AND SENORITA - CHRISTMAS HOUSE PARTY BY BINGOZ</image:title>
    </image:image>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/events/santa-and-senorita-chandigarh</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.95</priority>
    <image:image>
      <image:loc>${SITE_ORIGIN}/src/assets/images/santa_senorita_banner.jpg</image:loc>
      <image:title>Santa and Senorita Christmas House Party Chandigarh</image:title>
    </image:image>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/events/chandigarh</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/events/delhi</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/about</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/brand-deals</loc>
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
  sendSeoHtml(res, INDEX_PAGE, { canonicalPath: '/' });
});

app.get(['/events', '/events.html'], (req, res) => {
  sendSeoHtml(res, INDEX_PAGE, {
    title: 'Santa & Senorita Christmas House Party | fvk.cult',
    description: 'Book passes for Santa & Senorita Christmas House Party by Bingoz at THE APT, Dhakoli on 24 Dec from 6 PM. Limited 82-guest BYOB terrace party from ₹1200.',
    canonicalPath: '/events',
    imagePath: '/src/assets/images/santa_senorita_banner.jpg',
    imageWidth: '1400',
    imageHeight: '1869',
    imageAlt: 'Bingoz Presents Santa & Senorita - Christmas House Party at THE APT, Dhakoli'
  });
});

app.get(['/merch', '/merch.html'], (req, res) => {
  sendSeoHtml(res, INDEX_PAGE, {
    title: 'Drop 01 Merch & Streetwear | fvk.cult',
    description: 'Shop limited heavyweight hoodies, oversized tees, caps, totes, and afterhours gear from fvk.cult (FVK Cult) Drop 01. Enquire directly for sizing and pre-orders.',
    canonicalPath: '/merch',
    imagePath: '/assets/aistudio/954251167_18087929522379774_6215745425469161570_n_b9f8bff6.jpg',
    imageAlt: 'fvk.cult official logo'
  });
});

app.get(['/events/santa-and-senorita-chandigarh', '/events/santa-and-senorita-chandigarh.html'], (req, res) => {
  sendSeoHtml(res, EVENT_SANTA_PAGE, { canonicalPath: '/events/santa-and-senorita-chandigarh' });
});

app.get(['/events/chandigarh', '/events/chandigarh.html'], (req, res) => {
  sendSeoHtml(res, CITY_CHD_PAGE, { canonicalPath: '/events/chandigarh' });
});

app.get(['/events/delhi', '/events/delhi.html'], (req, res) => {
  sendSeoHtml(res, CITY_DEL_PAGE, { canonicalPath: '/events/delhi' });
});

app.get(['/about', '/about.html'], (req, res) => {
  sendSeoHtml(res, ABOUT_PAGE, { canonicalPath: '/about' });
});

app.get(['/brand-deals', '/brand-deals.html'], (req, res) => {
  sendSeoHtml(res, BRAND_DEALS_PAGE, { canonicalPath: '/brand-deals' });
});

const staticOpts = {
  index: false,
  setHeaders(res, filePath) {
    if (/\.(webp|jpg|jpeg|png|svg|woff2?)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (/\.js$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    }
  }
};

app.use(express.static(__dirname, staticOpts));
app.use(express.static(path.join(__dirname, 'public'), staticOpts));

app.use((req, res) => {
  if (path.extname(req.path)) {
    return res.status(404).end();
  }
  sendSeoHtml(res, INDEX_PAGE, { canonicalPath: '/' });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

module.exports = app;
