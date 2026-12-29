const express = require('express');
const fs = require('fs');
const path = require('path');
const store = require('./lib/store');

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
const NOENTRY_PAGE = path.join(__dirname, 'public', 'noentrypage.html');
const TYPE_GARDEN_PAGE = path.join(__dirname, 'public', 'type-garden.html');
const LOGIN_PAGE = path.join(__dirname, 'public', 'login.html');
const PRIVACY_PAGE = path.join(__dirname, 'public', 'privacy.html');
const TERMS_PAGE = path.join(__dirname, 'public', 'terms.html');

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

app.use('/api/admin/upload', express.json({ limit: '9mb' }));
app.use(express.json({ limit: '100kb' }));
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  if (err && err.type === 'entity.too.large') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(413).json({ error: 'File is too large. Please upload an image under 5 MB.' });
  }
  return next(err);
});

app.get('/robots.txt', (req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /noentrypage\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`);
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
  <url>
    <loc>${SITE_ORIGIN}/type-garden</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
    <image:image>
      <image:loc>${SITE_ORIGIN}/assets/aistudio/954251167_18087929522379774_6215745425469161570_n_b9f8bff6.jpg</image:loc>
      <image:title>Type Garden — Interactive Floral Typography by fvk.cult</image:title>
    </image:image>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/login</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/signup</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/privacy</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.4</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/terms</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.4</priority>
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

app.get('/type-garden', (req, res) => {
  sendSeoHtml(res, TYPE_GARDEN_PAGE, { canonicalPath: '/type-garden' });
});

app.get([
  '/type-garden.html',
  '/typegarden',
  '/typegarden.html',
  '/text-garden',
  '/text-garden.html',
  '/textgarden',
  '/textgarden.html',
  '/typ-garden',
  '/txet-garden',
  '/type-gardn',
  '/type-grden',
  '/flower-text',
  '/floral-text'
], (req, res) => {
  return res.redirect(301, '/type-garden');
});

app.get('/login', (req, res) => {
  sendSeoHtml(res, LOGIN_PAGE, {
    title: 'Log In — fvk.cult',
    description: 'Log in to your fvk.cult account for curated house-party guestlists, limited merch drops, and creator collaborations.',
    canonicalPath: '/login'
  });
});

app.get('/signup', (req, res) => {
  sendSeoHtml(res, LOGIN_PAGE, {
    title: 'Sign Up — fvk.cult',
    description: 'Create your fvk.cult account for house-party guestlists, early merch drop access, and creator club collabs.',
    canonicalPath: '/signup'
  });
});

app.get(['/login.html', '/signin', '/sign-in', '/auth'], (req, res) => {
  return res.redirect(301, '/login');
});

app.get(['/signup.html', '/sign-up', '/register'], (req, res) => {
  return res.redirect(301, '/signup');
});

app.get('/privacy', (req, res) => {
  sendSeoHtml(res, PRIVACY_PAGE, { canonicalPath: '/privacy' });
});

app.get(['/privacy.html', '/privacy-policy', '/privacy-policy.html'], (req, res) => {
  return res.redirect(301, '/privacy');
});

app.get('/terms', (req, res) => {
  sendSeoHtml(res, TERMS_PAGE, { canonicalPath: '/terms' });
});

app.get(['/terms.html', '/terms-and-conditions', '/terms-and-conditions.html', '/terms-of-service', '/tos'], (req, res) => {
  return res.redirect(301, '/terms');
});

app.get(['/creators-club', '/creator-club', '/creators-club.html', '/creator-club.html'], (req, res) => {
  return res.redirect(302, 'https://www.instagram.com/j/CF07ky6ehUr1fn7A/');
});

function setNoStoreNoIndex(res) {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
}

app.get(['/noentrypage', '/noentrypage.html'], (req, res) => {
  setNoStoreNoIndex(res);
  res.sendFile(NOENTRY_PAGE, (err) => {
    if (err && !res.headersSent) res.status(404).end();
  });
});

function getClientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket.remoteAddress || 'unknown';
}

function requireAdmin(req, res, next) {
  setNoStoreNoIndex(res);
  const token = store.extractBearer(req);
  if (!store.verifyToken(token)) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  return next();
}

app.get('/api/catalog', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(store.getPublicCatalog());
});

app.get('/api/admin/status', (req, res) => {
  setNoStoreNoIndex(res);
  const auth = store.getAuthState();
  const authenticated = store.verifyToken(store.extractBearer(req));
  res.json({ configured: auth.configured, source: auth.source, authenticated });
});

app.post('/api/admin/setup', (req, res) => {
  setNoStoreNoIndex(res);
  const ip = getClientIp(req);
  if (!store.checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes and try again.' });
  }
  const auth = store.getAuthState();
  if (auth.configured) {
    return res.status(409).json({ error: 'Admin password is already configured.' });
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8 || password.length > 128) {
    store.recordFailedAttempt(ip);
    return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
  }
  const data = store.readStore();
  data.adminAuth = store.hashPassword(password);
  store.writeStore(data);
  store.clearFailedAttempts(ip);
  return res.status(201).json({ token: store.signToken() });
});

app.post('/api/admin/login', (req, res) => {
  setNoStoreNoIndex(res);
  const ip = getClientIp(req);
  if (!store.checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Too many failed attempts. Please wait 15 minutes and try again.' });
  }
  const auth = store.getAuthState();
  if (!auth.configured) {
    return res.status(409).json({ error: 'Admin password has not been set up yet.' });
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!store.verifyAdminPassword(password)) {
    store.recordFailedAttempt(ip);
    return res.status(401).json({ error: 'Incorrect password.' });
  }
  store.clearFailedAttempts(ip);
  return res.json({ token: store.signToken() });
});

app.post('/api/admin/logout', (req, res) => {
  setNoStoreNoIndex(res);
  res.json({ ok: true });
});

app.post('/api/admin/change-password', requireAdmin, (req, res) => {
  const ip = getClientIp(req);
  if (!store.checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes and try again.' });
  }
  const auth = store.getAuthState();
  if (auth.source === 'env') {
    return res.status(400).json({ error: 'Password is managed by the ADMIN_PASSWORD environment variable.' });
  }
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (!store.verifyAdminPassword(currentPassword)) {
    store.recordFailedAttempt(ip);
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
  }
  const data = store.readStore();
  data.adminAuth = store.hashPassword(newPassword);
  store.writeStore(data);
  store.clearFailedAttempts(ip);
  return res.json({ ok: true });
});

app.get('/api/admin/data', requireAdmin, (req, res) => {
  res.json(store.getAdminSnapshot());
});

app.post('/api/admin/ads', requireAdmin, (req, res) => {
  const data = store.readStore();
  if (data.ads.length >= store.MAX_ADS) {
    return res.status(400).json({ error: `Maximum of ${store.MAX_ADS} ads reached. Delete an unused ad first.` });
  }
  const rawType = store.cleanStr(req.body?.targetType, 20).toLowerCase();
  const targetType = ['event', 'merch', 'custom'].includes(rawType) ? rawType : 'custom';
  const requestedTargetId = targetType === 'custom' ? '' : store.cleanStr(req.body?.targetId, 80);

  let target = null;
  if (targetType === 'event' && requestedTargetId) {
    target = data.events.find((ev) => ev.id === requestedTargetId) || null;
  } else if (targetType === 'merch' && requestedTargetId) {
    target = data.merch.find((item) => item.id === requestedTargetId) || null;
  }
  if (targetType !== 'custom' && requestedTargetId && !target) {
    return res.status(400).json({ error: 'Selected event or product was not found.' });
  }

  const defaultTitle = target ? (target.title || target.name || '') : '';
  const defaultBadge = target
    ? (targetType === 'event' ? (target.dateBadge || 'EVENT') : `${target.category || 'MERCH'} • DROP`)
    : 'FEATURED';
  const defaultSub = target
    ? (targetType === 'event'
      ? [target.venue, target.price].filter(Boolean).join(' • ')
      : [target.meta, target.price].filter(Boolean).join(' • '))
    : '';

  const title = store.cleanStr(req.body?.title, 120) || store.cleanStr(defaultTitle, 120);
  if (!title) {
    return res.status(400).json({ error: 'Ad title is required.' });
  }
  const badge = store.cleanStr(req.body?.badge, 60) || store.cleanStr(defaultBadge, 60);
  const subtitle = store.cleanStr(req.body?.subtitle, 140) || store.cleanStr(defaultSub, 140);
  const fallbackImg = (target && target.image) || store.IMAGE_PRESETS[0].src;
  const image = store.safeUrl(req.body?.image, fallbackImg) || fallbackImg;
  const imageWebp = store.findWebpForImage(image) || (target && target.image === image ? (target.imageWebp || '') : '');
  const ctaUrl = targetType === 'custom' ? store.safeUrl(req.body?.ctaUrl, '') : '';
  if (targetType === 'custom' && req.body?.ctaUrl && !ctaUrl) {
    return res.status(400).json({ error: 'Please enter a valid http(s) or relative URL.' });
  }
  const maxOrder = data.ads.reduce((m, ad) => Math.max(m, typeof ad.order === 'number' ? ad.order : 0), -1);

  data.ads.push({
    id: store.slugId('ad', title),
    targetType,
    targetId: target ? target.id : '',
    active: Boolean(req.body?.active),
    badge,
    title,
    subtitle,
    image,
    imageWebp,
    ctaUrl,
    order: maxOrder + 1
  });
  store.writeStore(data);
  return res.status(201).json(store.getAdminSnapshot());
});

app.get('/uploads/:filename', (req, res) => {
  const file = store.readUploadedPoster(req.params.filename);
  if (!file) {
    return res.status(404).end();
  }
  res.setHeader('Content-Type', file.mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.send(file.buffer);
});

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const result = store.saveUploadedPoster(req.body?.dataUrl);
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }
  return res.status(201).json(result);
});

app.patch('/api/admin/ads/:id', requireAdmin, (req, res) => {
  const data = store.readStore();
  const ad = data.ads.find((entry) => entry.id === req.params.id);
  if (!ad) {
    return res.status(404).json({ error: 'Ad not found.' });
  }
  const previousImage = ad.image;
  if (typeof req.body?.targetType === 'string') {
    const rawType = store.cleanStr(req.body.targetType, 20).toLowerCase();
    if (['event', 'merch', 'custom'].includes(rawType)) {
      ad.targetType = rawType;
      if (rawType === 'custom') ad.targetId = '';
    }
  }
  if (typeof req.body?.targetId === 'string' && ad.targetType !== 'custom') {
    const reqId = store.cleanStr(req.body.targetId, 80);
    if (!reqId) {
      ad.targetId = '';
    } else {
      const exists = ad.targetType === 'event'
        ? data.events.some((ev) => ev.id === reqId)
        : data.merch.some((item) => item.id === reqId);
      if (!exists) return res.status(400).json({ error: 'Selected event or product was not found.' });
      ad.targetId = reqId;
    }
  }
  if (typeof req.body?.active === 'boolean') ad.active = req.body.active;
  if (typeof req.body?.order === 'number' && Number.isFinite(req.body.order)) {
    ad.order = Math.max(0, Math.min(999, Math.floor(req.body.order)));
  }
  if (typeof req.body?.badge === 'string') ad.badge = store.cleanStr(req.body.badge, 60) || ad.badge;
  if (typeof req.body?.title === 'string') {
    const nextTitle = store.cleanStr(req.body.title, 120);
    if (!nextTitle) return res.status(400).json({ error: 'Ad title cannot be empty.' });
    ad.title = nextTitle;
  }
  if (typeof req.body?.subtitle === 'string') ad.subtitle = store.cleanStr(req.body.subtitle, 140);
  if (typeof req.body?.image === 'string') {
    const nextImg = store.safeUrl(req.body.image, '');
    if (!nextImg) return res.status(400).json({ error: 'Invalid image URL.' });
    ad.image = nextImg;
    ad.imageWebp = store.findWebpForImage(nextImg);
  }
  if (typeof req.body?.ctaUrl === 'string') {
    if (!req.body.ctaUrl.trim()) {
      ad.ctaUrl = '';
    } else {
      const nextCta = store.safeUrl(req.body.ctaUrl, '');
      if (!nextCta) return res.status(400).json({ error: 'Invalid link URL.' });
      ad.ctaUrl = nextCta;
    }
  }
  store.writeStore(data);
  if (previousImage && previousImage !== ad.image) {
    store.deleteUploadedPosterIfUnused(previousImage, data);
  }
  return res.json(store.getAdminSnapshot());
});

app.delete('/api/admin/ads/:id', requireAdmin, (req, res) => {
  const data = store.readStore();
  const target = data.ads.find((entry) => entry.id === req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'Ad not found.' });
  }
  const removedImage = target.image;
  data.ads = data.ads.filter((entry) => entry.id !== req.params.id);
  store.writeStore(data);
  if (removedImage) {
    store.deleteUploadedPosterIfUnused(removedImage, data);
  }
  return res.json(store.getAdminSnapshot());
});

app.post('/api/admin/merch', requireAdmin, (req, res) => {
  const data = store.readStore();
  if (data.merch.length >= store.MAX_MERCH) {
    return res.status(400).json({ error: `Maximum of ${store.MAX_MERCH} merch items reached.` });
  }
  const name = store.cleanStr(req.body?.name, 80);
  if (!name) {
    return res.status(400).json({ error: 'Product name is required.' });
  }
  const category = store.cleanStr(req.body?.category, 40) || 'Drop';
  const price = store.cleanStr(req.body?.price, 40);
  const meta = store.cleanStr(req.body?.meta, 100);
  const fallbackImg = store.IMAGE_PRESETS[1].src;
  const image = store.safeUrl(req.body?.image, fallbackImg) || fallbackImg;
  const imageWebp = store.findWebpForImage(image);

  data.merch.push({
    id: store.slugId('merch', name),
    name,
    category,
    meta,
    price,
    image,
    imageWebp
  });
  store.writeStore(data);
  return res.status(201).json(store.getAdminSnapshot());
});

app.patch('/api/admin/merch/:id', requireAdmin, (req, res) => {
  const data = store.readStore();
  const item = data.merch.find((entry) => entry.id === req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Merch item not found.' });
  }
  const previousImage = item.image;
  if (typeof req.body?.name === 'string') {
    const nextName = store.cleanStr(req.body.name, 80);
    if (!nextName) return res.status(400).json({ error: 'Product name cannot be empty.' });
    item.name = nextName;
  }
  if (typeof req.body?.category === 'string') {
    item.category = store.cleanStr(req.body.category, 40) || 'Drop';
  }
  if (typeof req.body?.price === 'string') {
    item.price = store.cleanStr(req.body.price, 40);
  }
  if (typeof req.body?.meta === 'string') {
    item.meta = store.cleanStr(req.body.meta, 100);
  }
  if (typeof req.body?.image === 'string') {
    const nextImg = store.safeUrl(req.body.image, '');
    if (!nextImg) return res.status(400).json({ error: 'Invalid image URL.' });
    item.image = nextImg;
    item.imageWebp = store.findWebpForImage(nextImg);
  }
  store.writeStore(data);
  if (previousImage && previousImage !== item.image) {
    store.deleteUploadedPosterIfUnused(previousImage, data);
  }
  return res.json(store.getAdminSnapshot());
});

app.delete('/api/admin/merch/:id', requireAdmin, (req, res) => {
  const data = store.readStore();
  const id = req.params.id;
  const target = data.merch.find((item) => item.id === id);
  if (!target) {
    return res.status(404).json({ error: 'Merch item not found.' });
  }
  const removedImage = target.image;
  data.merch = data.merch.filter((item) => item.id !== id);
  data.ads.forEach((ad) => {
    if (ad.targetType === 'merch' && ad.targetId === id) {
      ad.targetId = '';
      ad.active = false;
    }
  });
  store.writeStore(data);
  if (removedImage) {
    store.deleteUploadedPosterIfUnused(removedImage, data);
  }
  return res.json(store.getAdminSnapshot());
});

app.post('/api/admin/events', requireAdmin, (req, res) => {
  const data = store.readStore();
  if (data.events.length >= store.MAX_EVENTS) {
    return res.status(400).json({ error: `Maximum of ${store.MAX_EVENTS} events reached.` });
  }
  const title = store.cleanStr(req.body?.title, 120);
  if (!title) {
    return res.status(400).json({ error: 'Event title is required.' });
  }
  const dateBadge = store.cleanStr(req.body?.dateBadge, 60) || 'UPCOMING';
  const venue = store.cleanStr(req.body?.venue, 100) || 'TBA';
  const price = store.cleanStr(req.body?.price, 40);
  const description = store.cleanStr(req.body?.description, 600);
  const rawBookUrl = typeof req.body?.bookingUrl === 'string' ? req.body.bookingUrl.trim() : '';
  const bookingUrl = rawBookUrl ? store.safeUrl(rawBookUrl, '') : '';
  if (rawBookUrl && !bookingUrl) {
    return res.status(400).json({ error: 'Please enter a valid http(s) booking URL.' });
  }
  const fallbackImg = store.IMAGE_PRESETS[0].src;
  const image = store.safeUrl(req.body?.image, fallbackImg) || fallbackImg;
  const imageWebp = store.findWebpForImage(image);

  data.events.push({
    id: store.slugId('event', title),
    title,
    dateBadge,
    venue,
    price,
    bookingUrl,
    description,
    image,
    imageWebp,
    featured: false,
    createdAt: new Date().toISOString()
  });
  store.writeStore(data);
  return res.status(201).json(store.getAdminSnapshot());
});

app.patch('/api/admin/events/:id', requireAdmin, (req, res) => {
  const data = store.readStore();
  const ev = data.events.find((entry) => entry.id === req.params.id);
  if (!ev) {
    return res.status(404).json({ error: 'Event not found.' });
  }
  const previousImage = ev.image;
  if (typeof req.body?.title === 'string') {
    const nextTitle = store.cleanStr(req.body.title, 120);
    if (!nextTitle) return res.status(400).json({ error: 'Event title cannot be empty.' });
    ev.title = nextTitle;
  }
  if (typeof req.body?.dateBadge === 'string') {
    ev.dateBadge = store.cleanStr(req.body.dateBadge, 60) || 'UPCOMING';
  }
  if (typeof req.body?.venue === 'string') {
    ev.venue = store.cleanStr(req.body.venue, 100) || 'TBA';
  }
  if (typeof req.body?.price === 'string') {
    ev.price = store.cleanStr(req.body.price, 40);
  }
  if (typeof req.body?.description === 'string') {
    ev.description = store.cleanStr(req.body.description, 600);
  }
  if (typeof req.body?.bookingUrl === 'string') {
    const rawBookUrl = req.body.bookingUrl.trim();
    if (!rawBookUrl) {
      ev.bookingUrl = '';
    } else {
      const nextBook = store.safeUrl(rawBookUrl, '');
      if (!nextBook) return res.status(400).json({ error: 'Please enter a valid http(s) booking URL.' });
      ev.bookingUrl = nextBook;
    }
  }
  if (typeof req.body?.image === 'string') {
    const nextImg = store.safeUrl(req.body.image, '');
    if (!nextImg) return res.status(400).json({ error: 'Invalid poster image URL.' });
    ev.image = nextImg;
    ev.imageWebp = store.findWebpForImage(nextImg);
  }
  store.writeStore(data);
  if (previousImage && previousImage !== ev.image) {
    store.deleteUploadedPosterIfUnused(previousImage, data);
  }
  return res.json(store.getAdminSnapshot());
});

app.delete('/api/admin/events/:id', requireAdmin, (req, res) => {
  const data = store.readStore();
  const id = req.params.id;
  const target = data.events.find((ev) => ev.id === id);
  if (!target) {
    return res.status(404).json({ error: 'Event not found.' });
  }
  const removedImage = target.image;
  data.events = data.events.filter((ev) => ev.id !== id);
  data.ads.forEach((ad) => {
    if (ad.targetType === 'event' && ad.targetId === id) {
      ad.targetId = '';
      ad.active = false;
    }
  });
  store.writeStore(data);
  if (removedImage) {
    store.deleteUploadedPosterIfUnused(removedImage, data);
  }
  return res.json(store.getAdminSnapshot());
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

app.get('/firebase-applet-config.json', (req, res) => {
  const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
  fs.readFile(cfgPath, 'utf8', (err, raw) => {
    if (err) return res.status(404).json({ error: 'Firebase config not found.' });
    try {
      const parsed = JSON.parse(raw);
      const publicCfg = {
        projectId: parsed.projectId,
        appId: parsed.appId,
        apiKey: parsed.apiKey,
        authDomain: parsed.authDomain,
        firestoreDatabaseId: parsed.firestoreDatabaseId,
        storageBucket: parsed.storageBucket,
        messagingSenderId: parsed.messagingSenderId,
        measurementId: parsed.measurementId || '',
        oAuthClientId: parsed.oAuthClientId || '',
        recaptchaSiteKey: parsed.recaptchaSiteKey || ''
      };
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      return res.json(publicCfg);
    } catch {
      return res.status(500).json({ error: 'Invalid Firebase configuration.' });
    }
  });
});

app.use((req, res, next) => {
  const p = req.path.toLowerCase();
  if (
    p.startsWith('/data/') || p === '/data' ||
    p.startsWith('/lib/') || p === '/lib' ||
    p.startsWith('/.') || p.includes('/.') ||
    p === '/server.js' || p === '/build.js' ||
    p === '/package.json' || p === '/package-lock.json' ||
    p === '/bun.lock' || p === '/vercel.json' ||
    p === '/firestore.rules' || p === '/draft_firestore.rules' ||
    p === '/firebase-blueprint.json' || p === '/security_spec.md' ||
    p === '/eslint.config.mjs' || p === '/firestore.rules.test.ts'
  ) {
    return res.status(404).end();
  }
  return next();
});

app.use('/src/assets', express.static(path.join(__dirname, 'src', 'assets'), { ...staticOpts, dotfiles: 'deny' }));
app.get('/hero3d.js', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(__dirname, 'hero3d.js'));
});
app.use(express.static(path.join(__dirname, 'public'), { ...staticOpts, dotfiles: 'deny' }));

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
