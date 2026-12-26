const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const UPLOAD_NAME_RE = /^poster-[a-z0-9-]+\.(png|jpg|webp|gif)$/i;

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_EVENTS = 50;
const MAX_MERCH = 100;
const MAX_ADS = 20;

const memoryUploads = new Map();
const EXT_TO_MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif'
};

const IMAGE_PRESETS = [
  { label: 'Santa & Senorita Banner', src: '/src/assets/images/santa_senorita_banner.jpg', webp: '/src/assets/images/santa_senorita_banner.webp' },
  { label: 'Heavyweight Hoodie', src: '/src/assets/images/merch_heavyweight_hoodie_1796994222104.jpg', webp: '/src/assets/images/merch_heavyweight_hoodie_1796994222104.webp' },
  { label: 'Oversized Tee', src: '/src/assets/images/merch_oversized_tee_1796994222422.jpg', webp: '/src/assets/images/merch_oversized_tee_1796994222422.webp' },
  { label: 'Solo Hoodie', src: '/src/assets/images/merch_solo_hoodie_1796994434274.jpg', webp: '/src/assets/images/merch_solo_hoodie_1796994434274.webp' },
  { label: 'Cult Graphic Tee', src: '/src/assets/images/merch_cult_tee_1796994433527.jpg', webp: '/src/assets/images/merch_cult_tee_1796994433527.webp' },
  { label: 'Work Jacket', src: '/src/assets/images/merch_work_jacket_1796994435608.jpg', webp: '/src/assets/images/merch_work_jacket_1796994435608.webp' },
  { label: 'Chrome Cap', src: '/src/assets/images/merch_chrome_cap_1796994221868.jpg', webp: '/src/assets/images/merch_chrome_cap_1796994221868.webp' },
  { label: 'Track Cap', src: '/src/assets/images/merch_track_cap_1796994433207.jpg', webp: '/src/assets/images/merch_track_cap_1796994433207.webp' },
  { label: 'Canvas Tote', src: '/src/assets/images/merch_canvas_tote_1796994434379.jpg', webp: '/src/assets/images/merch_canvas_tote_1796994434379.webp' },
  { label: 'Crimson Tumbler', src: '/src/assets/images/merch_crimson_tumbler_1796994223814.jpg', webp: '/src/assets/images/merch_crimson_tumbler_1796994223814.webp' },
  { label: 'Red Cup Set', src: '/src/assets/images/merch_red_cup_1796994432800.jpg', webp: '/src/assets/images/merch_red_cup_1796994432800.webp' },
  { label: 'Hero Red Cup Scene', src: '/src/assets/images/hero_coke_table_wide_1796999298821.jpg', webp: '/src/assets/images/hero_coke_table_wide_1796999298821.webp' },
  { label: 'Creators Club Poster', src: '/src/assets/images/creators_club_clean_1798302525057.jpg', webp: '' }
];

function createDefaultStore() {
  return {
    adminAuth: null,
    events: [
      {
        id: 'santa-senorita',
        title: 'SANTA AND SENORITA - CHRISTMAS HOUSE PARTY BY BINGOZ',
        dateBadge: '24TH DEC • 6:00 PM',
        venue: 'THE APT, Dhakoli',
        price: 'From ₹1200',
        bookingUrl: 'https://r.swiggy.com/v1/swiggy/scenes/comms/100139960',
        description: 'Limited 82-guest BYOB Christmas Eve terrace house party at THE APT, Dhakoli with DJ music, festive surprises, snacks, and red & white dress code.',
        image: '/src/assets/images/santa_senorita_banner.jpg',
        imageWebp: '/src/assets/images/santa_senorita_banner.webp',
        featured: true,
        createdAt: '2026-12-14T00:00:00.000Z'
      }
    ],
    merch: [
      { id: 'heavyweight-hoodie', name: 'Heavyweight Hoodie', category: 'Apparel', meta: 'Boxy fleece • Limited run', price: '', image: '/src/assets/images/merch_heavyweight_hoodie_1796994222104.jpg', imageWebp: '/src/assets/images/merch_heavyweight_hoodie_1796994222104.webp' },
      { id: 'oversized-tee', name: 'Oversized Tee', category: 'Apparel', meta: 'Drop-shoulder cotton', price: '', image: '/src/assets/images/merch_oversized_tee_1796994222422.jpg', imageWebp: '/src/assets/images/merch_oversized_tee_1796994222422.webp' },
      { id: 'solo-hoodie', name: 'Solo Hoodie', category: 'Apparel', meta: 'Washed studio cut', price: '', image: '/src/assets/images/merch_solo_hoodie_1796994434274.jpg', imageWebp: '/src/assets/images/merch_solo_hoodie_1796994434274.webp' },
      { id: 'cult-graphic-tee', name: 'Cult Graphic Tee', category: 'Apparel', meta: 'Heavy jersey • Puff print', price: '', image: '/src/assets/images/merch_cult_tee_1796994433527.jpg', imageWebp: '/src/assets/images/merch_cult_tee_1796994433527.webp' },
      { id: 'work-jacket', name: 'Work Jacket', category: 'Outerwear', meta: 'Structured twill shell', price: '', image: '/src/assets/images/merch_work_jacket_1796994435608.jpg', imageWebp: '/src/assets/images/merch_work_jacket_1796994435608.webp' },
      { id: 'chrome-cap', name: 'Chrome Cap', category: 'Headwear', meta: 'Embroidered logo crown', price: '', image: '/src/assets/images/merch_chrome_cap_1796994221868.jpg', imageWebp: '/src/assets/images/merch_chrome_cap_1796994221868.webp' },
      { id: 'track-cap', name: 'Track Cap', category: 'Headwear', meta: 'Unstructured 6-panel', price: '', image: '/src/assets/images/merch_track_cap_1796994433207.jpg', imageWebp: '/src/assets/images/merch_track_cap_1796994433207.webp' },
      { id: 'canvas-tote', name: 'Canvas Tote', category: 'Carry', meta: 'Heavy duty daily carry', price: '', image: '/src/assets/images/merch_canvas_tote_1796994434379.jpg', imageWebp: '/src/assets/images/merch_canvas_tote_1796994434379.webp' },
      { id: 'crimson-tumbler', name: 'Crimson Tumbler', category: 'Object', meta: 'Insulated matte edition', price: '', image: '/src/assets/images/merch_crimson_tumbler_1796994223814.jpg', imageWebp: '/src/assets/images/merch_crimson_tumbler_1796994223814.webp' },
      { id: 'red-cup-set', name: 'Red Cup Set', category: 'Afterhours', meta: 'House party signature pack', price: '', image: '/src/assets/images/merch_red_cup_1796994432800.jpg', imageWebp: '/src/assets/images/merch_red_cup_1796994432800.webp' }
    ],
    ads: [
      {
        id: 'ad-santa-senorita',
        targetType: 'event',
        targetId: 'santa-senorita',
        active: true,
        badge: '24TH DEC • 6:00 PM',
        title: 'SANTA AND SENORITA - CHRISTMAS HOUSE PARTY BY BINGOZ',
        subtitle: 'THE APT, Dhakoli • From ₹1200',
        image: '/src/assets/images/santa_senorita_banner.jpg',
        imageWebp: '/src/assets/images/santa_senorita_banner.webp',
        ctaUrl: '',
        order: 0
      },
      {
        id: 'ad-drop-01',
        targetType: 'merch',
        targetId: 'heavyweight-hoodie',
        active: true,
        badge: 'DROP 01 • LIMITED',
        title: 'FVK.CULT HEAVYWEIGHT MERCH & GEAR',
        subtitle: 'Hoodies, Tees, Caps • Enquire Now',
        image: '/src/assets/images/merch_heavyweight_hoodie_1796994222104.jpg',
        imageWebp: '/src/assets/images/merch_heavyweight_hoodie_1796994222104.webp',
        ctaUrl: '',
        order: 1
      },
      {
        id: 'ad-creators-club',
        targetType: 'custom',
        targetId: '',
        active: true,
        badge: 'COMMUNITY • OPEN NOW',
        title: 'JOIN THE FVK.CULT CREATORS CLUB',
        subtitle: 'Filmmakers, Models & Creators • Join IG',
        image: '/src/assets/images/creators_club_clean_1798302525057.jpg',
        imageWebp: '',
        ctaUrl: 'https://www.instagram.com/j/CF07ky6ehUr1fn7A/',
        order: 2
      }
    ]
  };
}

let memoryStore = null;

function readStore() {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      if (parsed && Array.isArray(parsed.events) && Array.isArray(parsed.merch) && Array.isArray(parsed.ads)) {
        memoryStore = {
          adminAuth: parsed.adminAuth && parsed.adminAuth.hash && parsed.adminAuth.salt ? parsed.adminAuth : null,
          events: parsed.events,
          merch: parsed.merch,
          ads: parsed.ads
        };
        return memoryStore;
      }
    }
  } catch (err) {
    console.warn('Could not read data/store.json, using defaults:', err.message);
  }
  memoryStore = createDefaultStore();
  writeStore(memoryStore);
  return memoryStore;
}

function writeStore(next) {
  memoryStore = next;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, STORE_PATH);
    return true;
  } catch (err) {
    console.warn('Could not persist data/store.json (kept in memory):', err.message);
    return false;
  }
}

function cleanStr(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

function safeUrl(val, fallback = '') {
  const s = cleanStr(val, 500);
  if (!s) return fallback;
  if (s.startsWith('/') && !s.startsWith('//') && !s.includes('\\')) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
  } catch (_) {
    return fallback;
  }
  return fallback;
}

function findWebpForImage(imgUrl) {
  if (!imgUrl) return '';
  const preset = IMAGE_PRESETS.find((p) => p.src === imgUrl);
  return preset ? preset.webp : '';
}

function slugId(prefix, label) {
  const base = cleanStr(label, 40)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || prefix;
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyScrypt(password, record) {
  if (!record || !record.salt || !record.hash) return false;
  try {
    const candidate = crypto.scryptSync(password, record.salt, 64);
    const expected = Buffer.from(record.hash, 'hex');
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch (_) {
    return false;
  }
}

function verifyEnvPassword(password, envPass) {
  const a = Buffer.from(String(password), 'utf8');
  const b = Buffer.from(String(envPass), 'utf8');
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB) && a.length === b.length;
}

function getEnvAdminPassword() {
  const v = process.env.ADMIN_PASSWORD;
  return typeof v === 'string' && v.trim().length > 0 ? v : '';
}

function getAuthState() {
  const envPass = getEnvAdminPassword();
  if (envPass) return { configured: true, source: 'env' };
  const store = readStore();
  if (store.adminAuth && store.adminAuth.hash && store.adminAuth.salt) {
    return { configured: true, source: 'setup' };
  }
  return { configured: false, source: 'none' };
}

function verifyAdminPassword(password) {
  if (typeof password !== 'string' || !password) return false;
  const envPass = getEnvAdminPassword();
  if (envPass) return verifyEnvPassword(password, envPass);
  const store = readStore();
  return verifyScrypt(password, store.adminAuth);
}

function signToken() {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS, n: crypto.randomBytes(8).toString('hex') }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || data.role !== 'admin' || typeof data.exp !== 'number') return false;
    return data.exp > Date.now();
  } catch (_) {
    return false;
  }
}

function extractBearer(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

const failedAttempts = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 10;

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = failedAttempts.get(ip);
  if (!entry || now > entry.resetAt) return true;
  return entry.count < MAX_FAILED_ATTEMPTS;
}

function recordFailedAttempt(ip) {
  const now = Date.now();
  const entry = failedAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    failedAttempts.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
  if (failedAttempts.size > 500) {
    for (const [k, v] of failedAttempts.entries()) {
      if (now > v.resetAt) failedAttempts.delete(k);
    }
  }
}

function clearFailedAttempts(ip) {
  failedAttempts.delete(ip);
}

function getPublicCatalog() {
  const store = readStore();
  const activeAds = store.ads
    .filter((ad) => Boolean(ad.active))
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0));
  return {
    events: store.events,
    merch: store.merch,
    ads: activeAds
  };
}

function getAdminSnapshot() {
  const store = readStore();
  const sortedAds = store.ads.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  const authState = getAuthState();
  return {
    events: store.events,
    merch: store.merch,
    ads: sortedAds,
    imagePresets: IMAGE_PRESETS,
    passwordSource: authState.source
  };
}

function detectImageType(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  const head6 = buf.toString('ascii', 0, 6);
  if (head6 === 'GIF87a' || head6 === 'GIF89a') {
    return { ext: 'gif', mime: 'image/gif' };
  }
  return null;
}

function saveUploadedPoster(dataUrl) {
  if (typeof dataUrl !== 'string') {
    return { error: 'Please select an image file to upload.' };
  }
  const match = dataUrl.trim().match(/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\r\n]+)$/i);
  if (!match) {
    return { error: 'Only PNG, JPG, WebP, or GIF images are allowed.' };
  }
  const rawBase64 = match[1].replace(/\s+/g, '');
  if (!rawBase64) {
    return { error: 'Selected image file is empty.' };
  }
  const approxBytes = Math.floor((rawBase64.length * 3) / 4);
  if (approxBytes > MAX_UPLOAD_BYTES + 1024) {
    return { error: 'Image is too large. Please upload a poster under 5 MB.' };
  }
  const buf = Buffer.from(rawBase64, 'base64');
  if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
    return { error: 'Image must be between 1 byte and 5 MB.' };
  }
  const detected = detectImageType(buf);
  if (!detected) {
    return { error: 'File contents do not match a valid PNG, JPG, WebP, or GIF image.' };
  }

  const filename = `poster-${Date.now().toString(36)}-${crypto.randomBytes(8).toString('hex')}.${detected.ext}`;
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    return { error: 'Invalid upload destination.' };
  }

  memoryUploads.set(filename, { buffer: buf, mime: detected.mime });
  try {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const tmp = `${resolved}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, buf);
    fs.renameSync(tmp, resolved);
  } catch (err) {
    console.warn('Could not persist upload to disk (kept in memory):', err.message);
  }

  return {
    url: `/uploads/${filename}`,
    filename,
    mime: detected.mime,
    size: buf.length
  };
}

function readUploadedPoster(filename) {
  if (typeof filename !== 'string' || !UPLOAD_NAME_RE.test(filename)) return null;
  const ext = filename.split('.').pop().toLowerCase();
  const mime = EXT_TO_MIME[ext];
  if (!mime) return null;

  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) return null;
  try {
    if (fs.existsSync(resolved)) {
      return { buffer: fs.readFileSync(resolved), mime };
    }
  } catch (_) {
    // Fall back to in-memory copy
  }
  if (memoryUploads.has(filename)) {
    return memoryUploads.get(filename);
  }
  return null;
}

function deleteUploadedPosterIfUnused(imgUrl, storeData) {
  if (typeof imgUrl !== 'string' || !imgUrl.startsWith('/uploads/')) return;
  const filename = imgUrl.slice('/uploads/'.length);
  if (!UPLOAD_NAME_RE.test(filename)) return;
  const stillUsed =
    storeData.ads.some((a) => a.image === imgUrl) ||
    storeData.merch.some((m) => m.image === imgUrl) ||
    storeData.events.some((e) => e.image === imgUrl);
  if (stillUsed) return;

  memoryUploads.delete(filename);
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) return;
  try {
    if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
  } catch (_) {
    // Best-effort cleanup
  }
}

module.exports = {
  MAX_EVENTS,
  MAX_MERCH,
  MAX_ADS,
  MAX_UPLOAD_BYTES,
  IMAGE_PRESETS,
  readStore,
  writeStore,
  cleanStr,
  safeUrl,
  findWebpForImage,
  slugId,
  hashPassword,
  getEnvAdminPassword,
  getAuthState,
  verifyAdminPassword,
  signToken,
  verifyToken,
  extractBearer,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
  saveUploadedPoster,
  readUploadedPoster,
  deleteUploadedPosterIfUnused,
  getPublicCatalog,
  getAdminSnapshot
};
