import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import { getFirestore, doc, getDoc } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const CACHE_KEY = 'fvk_nav_profile';

function getFirstInitial(name) {
  const cleaned = String(name || '').trim().replace(/^@+/, '');
  if (!cleaned) return 'M';
  const match = cleaned.match(/[A-Za-z0-9]/);
  return (match ? match[0] : cleaned[0]).toUpperCase();
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.initial !== 'string') return null;
    return {
      initial: getFirstInitial(parsed.initial),
      label: typeof parsed.label === 'string' ? parsed.label.slice(0, 60) : ''
    };
  } catch {
    return null;
  }
}

function writeCache(info) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      initial: getFirstInitial(info.initial),
      label: String(info.label || '').slice(0, 60)
    }));
  } catch {
    // ignore storage errors
  }
}

function clearCache() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

function buildAvatarSpan(className, initial) {
  const av = document.createElement('span');
  av.className = className;
  av.setAttribute('aria-hidden', 'true');
  av.textContent = getFirstInitial(initial);
  return av;
}

function applySignedInNav(info) {
  const initial = getFirstInitial(info.initial || info.label);
  const label = info.label || 'Member';

  // Hero top bar button (index.html)
  const heroBtn = document.getElementById('heroSignBtn');
  if (heroBtn) {
    heroBtn.classList.add('is-profile');
    heroBtn.setAttribute('aria-label', `Open profile (${label})`);
    heroBtn.setAttribute('title', `Profile — ${label}`);
    heroBtn.replaceChildren(
      buildAvatarSpan('hero-profile-avatar', initial),
      (() => {
        const txt = document.createElement('span');
        txt.className = 'hero-profile-label';
        txt.textContent = 'PROFILE';
        return txt;
      })()
    );
  }

  // Slide-out menu (index.html)
  const loginLink = document.getElementById('loginLink');
  const signupLink = document.getElementById('signupLink');
  if (loginLink) {
    loginLink.classList.add('is-profile');
    loginLink.setAttribute('href', '/login');
    loginLink.setAttribute('aria-label', `Open profile (${label})`);
    loginLink.replaceChildren(
      buildAvatarSpan('menu-profile-avatar', initial),
      (() => {
        const txt = document.createElement('span');
        txt.textContent = 'profile';
        return txt;
      })()
    );
  }
  if (signupLink && signupLink.parentElement) {
    signupLink.parentElement.style.display = 'none';
  }

  // Standard page CTAs (privacy.html, terms.html, etc.)
  document.querySelectorAll('[data-auth-cta="header"]').forEach((el) => {
    el.classList.add('is-profile');
    el.setAttribute('href', '/login');
    el.setAttribute('aria-label', `Open profile (${label})`);
    el.setAttribute('title', `Profile — ${label}`);
    el.replaceChildren(
      buildAvatarSpan('cta-profile-avatar', initial),
      (() => {
        const txt = document.createElement('span');
        txt.textContent = 'Profile';
        return txt;
      })()
    );
  });

  document.querySelectorAll('[data-auth-cta="footer"]').forEach((el) => {
    el.setAttribute('href', '/login');
    el.textContent = 'View Profile';
  });
}

function applySignedOutNav() {
  const heroBtn = document.getElementById('heroSignBtn');
  if (heroBtn) {
    heroBtn.classList.remove('is-profile');
    heroBtn.setAttribute('aria-label', 'Sign up or log in');
    heroBtn.removeAttribute('title');
    const sp = document.createElement('span');
    sp.textContent = 'SIGNUP/IN';
    heroBtn.replaceChildren(sp);
  }

  const loginLink = document.getElementById('loginLink');
  const signupLink = document.getElementById('signupLink');
  if (loginLink) {
    loginLink.classList.remove('is-profile');
    loginLink.setAttribute('href', '/login');
    loginLink.removeAttribute('aria-label');
    loginLink.textContent = 'login';
  }
  if (signupLink && signupLink.parentElement) {
    signupLink.parentElement.style.display = '';
  }

  document.querySelectorAll('[data-auth-cta="header"]').forEach((el) => {
    el.classList.remove('is-profile');
    el.setAttribute('href', '/login');
    el.removeAttribute('aria-label');
    el.removeAttribute('title');
    el.textContent = 'Log in';
  });

  document.querySelectorAll('[data-auth-cta="footer"]').forEach((el) => {
    el.setAttribute('href', '/login');
    el.textContent = 'Back to Log in';
  });
}

// Instant paint from cached non-sensitive initial/label to prevent flash
const cached = readCache();
if (cached) {
  applySignedInNav(cached);
}

function deriveInfo(user, profile) {
  const displaySource =
    profile?.fullName ||
    (profile?.instagram ? profile.instagram.replace(/^@+/, '') : '') ||
    user?.displayName ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'Member';
  return {
    initial: getFirstInitial(displaySource),
    label: String(displaySource).trim()
  };
}

async function initAuthNav() {
  try {
    const res = await fetch('/firebase-applet-config.json', { cache: 'no-cache' });
    if (!res.ok) return;
    const cfg = await res.json();
    const app = getApps().length ? getApp() : initializeApp(cfg);
    const auth = getAuth(app);
    // CRITICAL: Explicitly pass cfg.firestoreDatabaseId (never rely on '(default)')
    const db = getFirestore(app, cfg.firestoreDatabaseId);

    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        clearCache();
        applySignedOutNav();
        return;
      }

      // Immediately show auth-derived initial while Firestore profile loads
      const quickInfo = deriveInfo(user, null);
      writeCache(quickInfo);
      applySignedInNav(quickInfo);

      if (!user.emailVerified) return;

      const profilePath = `users/${user.uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) {
          const fullInfo = deriveInfo(user, snap.data());
          writeCache(fullInfo);
          applySignedInNav(fullInfo);
        }
      } catch (error) {
        console.error('Firestore Error: ', JSON.stringify({
          error: error instanceof Error ? error.message : String(error),
          authInfo: {
            userId: user.uid,
            email: user.email,
            emailVerified: user.emailVerified,
            isAnonymous: user.isAnonymous,
            tenantId: user.tenantId,
            providerInfo: (user.providerData || []).map((p) => ({
              providerId: p.providerId,
              email: p.email
            }))
          },
          operationType: 'get',
          path: profilePath
        }));
      }
    });
  } catch (err) {
    console.error('Auth nav init failed:', err);
  }
}

initAuthNav();
