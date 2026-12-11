export function initHeroScene({ stageEl, canvasEl, photoImgEl, streamCanvasEl, wordmarkEl }) {
  if (!stageEl || !canvasEl) return () => {};

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fxCtx = canvasEl.getContext('2d', { alpha: true });
  const streamCtx = streamCanvasEl ? streamCanvasEl.getContext('2d', { alpha: true }) : null;
  if (!fxCtx) return () => {};

  let stageW = 1;
  let stageH = 1;
  let dpr = 1;
  let disposed = false;
  let running = false;
  let frameId = 0;

  /* ------------------------------------------------------------------
   * Compute object-fit: cover geometry matching CSS heroPhotoImg
   * ---------------------------------------------------------------- */
  function getCoverMetrics(imgW, imgH, boxW, boxH) {
    if (!imgW || !imgH || !boxW || !boxH) {
      return { dx: 0, dy: 0, dw: boxW, dh: boxH };
    }
    const imgRatio = imgW / imgH;
    const boxRatio = boxW / boxH;
    let dw;
    let dh;
    if (boxRatio > imgRatio) {
      dw = boxW;
      dh = boxW / imgRatio;
    } else {
      dh = boxH;
      dw = boxH * imgRatio;
    }
    const dx = (boxW - dw) * 0.5;
    const dy = (boxH - dh) * 0.52;
    return { dx, dy, dw, dh };
  }

  /* ------------------------------------------------------------------
   * Chroma + Luminance Key for Upper Falling Coke Stream Overlay
   * Composites real backlit cola & droplets IN FRONT of silver FVK
   * ---------------------------------------------------------------- */
  let lastKeySrc = '';
  let lastKeyW = 0;
  let lastKeyH = 0;

  function renderStreamCutout() {
    if (!streamCanvasEl || !streamCtx || !photoImgEl) return;
    if (!photoImgEl.complete || !photoImgEl.naturalWidth) return;

    const src = photoImgEl.currentSrc || photoImgEl.src || '';
    const cw = Math.max(1, Math.round(stageW * dpr));
    const ch = Math.max(1, Math.round(stageH * dpr));

    if (src === lastKeySrc && cw === lastKeyW && ch === lastKeyH) return;
    lastKeySrc = src;
    lastKeyW = cw;
    lastKeyH = ch;

    streamCanvasEl.width = cw;
    streamCanvasEl.height = ch;

    const { dx, dy, dw, dh } = getCoverMetrics(
      photoImgEl.naturalWidth,
      photoImgEl.naturalHeight,
      cw,
      ch,
    );

    /* Only key upper region covering FVK above cup splash rim */
    const isPortrait = stageH > stageW;
    const maskStart = Math.round(ch * (isPortrait ? 0.45 : 0.35));
    const maskEnd = Math.round(ch * (isPortrait ? 0.56 : 0.44));

    streamCtx.clearRect(0, 0, cw, ch);
    streamCtx.drawImage(photoImgEl, dx, dy, dw, dh);

    if (maskEnd <= 0) return;

    let imgData;
    try {
      imgData = streamCtx.getImageData(0, 0, cw, maskEnd);
    } catch {
      /* Fallback if canvas tainted: use CSS screen blend mode */
      streamCanvasEl.style.mixBlendMode = 'screen';
      return;
    }

    const data = imgData.data;
    const fadeSpan = Math.max(1, maskEnd - maskStart);

    for (let y = 0; y < maskEnd; y++) {
      const yFade = y <= maskStart ? 1 : 1 - (y - maskStart) / fadeSpan;
      const rowOffset = y * cw * 4;
      for (let x = 0; x < cw; x++) {
        const i = rowOffset + x * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        const warmth = Math.max(0, r - b);
        const signal = Math.max(lum, warmth * 1.9);

        /* Tight key drops studio haze completely and keeps amber pour translucent so F V K stays crisp */
        let a = (signal - 30) / 48;
        if (a <= 0) {
          data[i + 3] = 0;
          continue;
        }
        if (a > 1) a = 1;
        data[i + 3] = Math.round(a * a * yFade * 0.78 * 255);
      }
    }

    streamCtx.putImageData(imgData, 0, 0);
    streamCtx.clearRect(0, maskEnd, cw, ch - maskEnd);
  }

  /* ------------------------------------------------------------------
   * Subtle Cinema Fizz Motes & Ambient Studio Sparks (Zero Clutter)
   * ---------------------------------------------------------------- */
  const SPARK_COUNT = 34;
  const sparks = [];
  function resetSpark(s, initial) {
    const isPortrait = stageH > stageW;
    const cupX = 0.5;
    const cupRimY = isPortrait ? 0.55 : 0.42;
    const streamTopX = isPortrait ? 0.14 : 0.42;

    if (Math.random() < 0.65) {
      /* Warm golden fizz mist rising gently from splash crown */
      const spread = (Math.random() - 0.5) * (isPortrait ? 0.28 : 0.18);
      s.x = cupX + spread;
      s.y = cupRimY - Math.random() * 0.04;
      s.vx = spread * 0.14 + (Math.random() - 0.5) * 0.015;
      s.vy = -(0.025 + Math.random() * 0.055);
    } else {
      /* Tiny light glints drifting down along the pour path */
      const t = Math.random() * 0.85;
      s.x = streamTopX + (cupX - streamTopX) * t + (Math.random() - 0.5) * 0.04;
      s.y = t * cupRimY;
      s.vx = (Math.random() - 0.5) * 0.012;
      s.vy = 0.04 + Math.random() * 0.07;
    }
    s.r = 0.9 + Math.random() * 1.9;
    s.maxLife = 1.6 + Math.random() * 2.2;
    s.life = initial ? Math.random() * s.maxLife : 0;
    s.alpha = 0.25 + Math.random() * 0.48;
  }

  for (let i = 0; i < SPARK_COUNT; i++) {
    const s = { x: 0.5, y: 0.4, vx: 0, vy: 0, r: 1.4, life: 0, maxLife: 2, alpha: 0.4 };
    resetSpark(s, true);
    sparks.push(s);
  }

  /* ------------------------------------------------------------------
   * Viewport Sizing + Mouse Parallax State
   * ---------------------------------------------------------------- */
  let pointerX = 0;
  let pointerY = 0;
  let smoothX = 0;
  let smoothY = 0;

  function onPointerMove(e) {
    const rect = stageEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  }
  stageEl.addEventListener('pointermove', onPointerMove, { passive: true });

  function updateSize() {
    stageW = Math.max(1, stageEl.clientWidth || window.innerWidth);
    stageH = Math.max(1, stageEl.clientHeight || window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasEl.width = Math.round(stageW * dpr);
    canvasEl.height = Math.round(stageH * dpr);
    renderStreamCutout();
  }

  if (photoImgEl) {
    const syncCutout = () => {
      if (typeof photoImgEl.decode === 'function') {
        photoImgEl.decode().then(renderStreamCutout).catch(renderStreamCutout);
      } else {
        renderStreamCutout();
      }
    };
    photoImgEl.addEventListener('load', syncCutout);
    if (photoImgEl.complete && photoImgEl.naturalWidth) syncCutout();
  }

  updateSize();
  requestAnimationFrame(() => {
    if (!disposed) updateSize();
  });
  window.addEventListener('resize', updateSize);

  /* ------------------------------------------------------------------
   * Render Loop (Cinematic Ken Burns Push + Parallax + Amber Sparks)
   * ---------------------------------------------------------------- */
  let prevTime = performance.now();
  const startTime = prevTime;

  function drawFrame(now) {
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    prevTime = now;
    const elapsed = (now - startTime) / 1000;

    if (!prefersReduced) {
      const damp = 1 - Math.exp(-5.0 * Math.max(dt, 0.016));
      smoothX += (pointerX - smoothX) * damp;
      smoothY += (pointerY - smoothY) * damp;

      /* Subtle continuous cinema camera breathing (Ken Burns push + parallax) */
      const breathScale = 1.025 + Math.sin(elapsed * 0.24) * 0.012;
      const panX = -smoothX * 10 + Math.sin(elapsed * 0.19) * 4;
      const panY = -smoothY * 6 + Math.cos(elapsed * 0.16) * 3;
      const mediaTransform = `translate3d(${panX.toFixed(2)}px, ${panY.toFixed(2)}px, 0) scale(${breathScale.toFixed(4)})`;

      if (photoImgEl) photoImgEl.style.transform = mediaTransform;
      if (streamCanvasEl) streamCanvasEl.style.transform = mediaTransform;
      if (wordmarkEl) {
        const wx = -smoothX * 4;
        const wy = -smoothY * 2.5;
        wordmarkEl.style.transform = `translate3d(${wx.toFixed(2)}px, ${wy.toFixed(2)}px, 0)`;
      }
    }

    /* Draw subtle studio spotlight glow & drifting golden carbonation sparks */
    const w = canvasEl.width;
    const h = canvasEl.height;
    fxCtx.clearRect(0, 0, w, h);

    if (!prefersReduced) {
      const isPortrait = stageH > stageW;
      const glowX = w * 0.5;
      const glowY = h * (isPortrait ? 0.52 : 0.40);
      const glowR = Math.max(w, h) * 0.34;
      const pulse = 0.08 + Math.sin(elapsed * 0.9) * 0.025;

      const grad = fxCtx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowR);
      grad.addColorStop(0, `rgba(255, 148, 48, ${pulse.toFixed(3)})`);
      grad.addColorStop(0.55, 'rgba(180, 68, 12, 0.03)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      fxCtx.fillStyle = grad;
      fxCtx.fillRect(0, 0, w, h);

      fxCtx.save();
      fxCtx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.life >= s.maxLife) resetSpark(s, false);

        const k = s.life / s.maxLife;
        const fade = k < 0.2 ? k / 0.2 : 1 - Math.max(0, (k - 0.55) / 0.45);
        const px = s.x * w;
        const py = s.y * h;
        const pr = s.r * dpr;

        fxCtx.beginPath();
        fxCtx.arc(px, py, pr, 0, Math.PI * 2);
        fxCtx.fillStyle = `rgba(255, 198, 112, ${(s.alpha * fade).toFixed(3)})`;
        fxCtx.fill();
      }
      fxCtx.restore();
    }
  }

  function tick(now) {
    if (disposed || !running) return;
    drawFrame(now);
    if (!prefersReduced) frameId = requestAnimationFrame(tick);
  }

  function start() {
    if (disposed || running) return;
    running = true;
    prevTime = performance.now();
    renderStreamCutout();
    tick(prevTime);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frameId);
  }

  const obs =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            if (entries[0] && entries[0].isIntersecting) start();
            else stop();
          },
          { threshold: 0.02 },
        )
      : null;
  if (obs) obs.observe(stageEl);

  const onVisibility = () => {
    if (document.hidden) stop();
    else start();
  };
  document.addEventListener('visibilitychange', onVisibility);

  renderStreamCutout();
  drawFrame(performance.now());
  start();

  return function disposeHeroScene() {
    disposed = true;
    stop();
    if (obs) obs.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    stageEl.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', updateSize);
  };
}
