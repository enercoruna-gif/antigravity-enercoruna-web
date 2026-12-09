(() => {
  const qs = new URLSearchParams(window.location.search);
  const IS_SHOT = qs.get('screenshot') === '1';
  const REDUCED = qs.get('reducedMotion') === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COARSE = window.matchMedia('(pointer: coarse)').matches;

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const prog = (v, a, b) => clamp((v - a) / Math.max(1e-6, b - a));
  const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOut = t => {
    const x = clamp(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const $ = id => document.getElementById(id);

  const header = $('corner-header');
  const loader = $('stage-loader');
  const scenes = [1, 2, 3, 4, 5].map(i => ({
    el: $(`scene-${i}`),
    bg: $(`s${i}-scene`),
    mid: $(`s${i}-mid`),
    near: $(`s${i}-near`)
  }));
  const coverTitle = $('cover-title');
  const beats = {
    2: $('beat-2'),
    3: $('beat-3'),
    4: $('beat-4'),
    5: $('beat-5')
  };
  const wipe1 = $('wipe-1');
  const wipe2 = $('wipe-2');
  const wipe3L = $('wipe-3-l');
  const wipe3R = $('wipe-3-r');

  // Strict non-overlapping transition windows
  const T1 = [0.16, 0.22]; // Lateral concrete column R -> L
  const T2 = [0.36, 0.42]; // Vertical oak beam B -> T
  const T3 = [0.56, 0.62]; // Symmetrical sliding doors close & part
  const T4 = [0.76, 0.82]; // Clean vertical pan into sunlit finale

  let targetP = qs.has('p') ? clamp(parseFloat(qs.get('p')) || 0) : 0;
  let currentP = targetP;
  let px = 0, py = 0, tpx = 0, tpy = 0;

  function setSceneVisible(idx, vis) {
    const s = scenes[idx];
    s.el.style.visibility = vis ? 'visible' : 'hidden';
    if (!vis) {
      s.el.style.clipPath = 'none';
      s.el.style.opacity = '1';
      s.bg.style.filter = 'none';
      s.near.style.filter = 'none';
    }
  }

  function applyBeat(el, op, dy) {
    const vis = op > 0.01;
    el.style.visibility = vis ? 'visible' : 'hidden';
    el.style.opacity = op.toFixed(3);
    el.classList.toggle('active', op > 0.55);
    const isCenter = el.classList.contains('beat-center') && window.innerWidth > 760;
    const base = isCenter ? 'translateX(-50%) ' : '';
    el.style.transform = REDUCED ? (base || 'none') : `${base}translateY(${dy.toFixed(1)}px)`;
  }

  function render(p) {
    p = clamp(p);
    const m = REDUCED ? 0 : 1;
    const mx = (REDUCED || COARSE || IS_SHOT) ? 0 : px;
    const my = (REDUCED || COARSE || IS_SHOT) ? 0 : py;

    // Header hidden at p = 0; reveals minimal corner anchors once scrolling starts
    const showHeader = p > 0.04;
    header.classList.toggle('visible', showHeader);
    header.classList.toggle('on-dark', p >= 0.59 && p < 0.795);
    if (showHeader) header.removeAttribute('inert');
    else header.setAttribute('inert', '');

    // Determine active scenes strictly within rest + transition windows
    const s1On = p < T1[1];
    const s2On = p >= T1[0] && p < T2[1];
    const s3On = p >= T2[0] && p < 0.59;
    const s4On = p >= 0.59 && p < T4[1];
    const s5On = p >= T4[0];

    setSceneVisible(0, s1On);
    setSceneVisible(1, s2On);
    setSceneVisible(2, s3On);
    setSceneVisible(3, s4On);
    setSceneVisible(4, s5On);

    // ===== SCENE 1: COVER (0.00 -> 0.22) =====
    if (s1On) {
      const sp = prog(p, 0, T1[1]);
      scenes[0].el.style.zIndex = 10;
      scenes[0].bg.style.transform = `translate3d(${(mx * -8).toFixed(1)}px, ${(lerp(0, -24, sp) * m + my * -6).toFixed(1)}px, 0) scale(${(1.0 + sp * 0.05 * m).toFixed(4)})`;
      // Monumental Z-sandwiched title drifts at mid-depth speed behind Torre de Hércules
      const tOp = 1 - easeOut(prog(p, 0.07, 0.16));
      coverTitle.style.opacity = tOp.toFixed(3);
      coverTitle.style.visibility = tOp > 0.01 ? 'visible' : 'hidden';
      coverTitle.style.transform = `translate3d(${(mx * 10).toFixed(1)}px, ${(lerp(0, -68, sp) * m).toFixed(1)}px, 0) scale(${(1 + sp * 0.07 * m).toFixed(4)})`;
      // Torre de Hércules in z-mid rises slightly faster in front of the letters
      scenes[0].mid.style.transform = `translate3d(${(mx * 16).toFixed(1)}px, ${(lerp(0, 32, sp) * m + my * 10).toFixed(1)}px, 0) scale(${(1.0 + sp * 0.09 * m).toFixed(4)})`;
      // Near-lens left overhang drifts 2.5x faster outward (left-anchored: -tx allowed)
      scenes[0].near.style.transform = `translate3d(${(lerp(0, -140, sp) * m + mx * 28).toFixed(1)}px, ${(my * 14).toFixed(1)}px, 0) scale(${(1.0 + sp * 0.14 * m).toFixed(4)})`;
    }

    // ===== TRANSITION 1 -> 2: LATERAL CONCRETE COLUMN WIPE (0.16 -> 0.22) =====
    if (p >= T1[0] && p <= T1[1]) {
      const wp = easeInOut(prog(p, T1[0], T1[1]));
      const colX = lerp(72, -72, wp); // % of 16:9 width
      wipe1.style.visibility = 'visible';
      wipe1.style.transform = `translate3d(${colX.toFixed(2)}%, 0, 0)`;
      // Clip incoming Scene 2 strictly inside the solid column spine (center 34%..66%)
      const seam = clamp(50 + colX, 0, 100);
      scenes[1].el.style.zIndex = 12;
      scenes[1].el.style.clipPath = `inset(0 0 0 ${seam.toFixed(2)}%)`;
    } else {
      wipe1.style.visibility = 'hidden';
      if (s2On) {
        scenes[1].el.style.zIndex = 12;
        scenes[1].el.style.clipPath = 'none';
      }
    }

    // ===== SCENE 2: OBRA CLARA (0.16 -> 0.42) =====
    if (s2On) {
      const sp = prog(p, T1[1], T2[0]);
      scenes[1].bg.style.transform = `translate3d(${(lerp(14, -18, sp) * m + mx * -8).toFixed(1)}px, ${(my * -6).toFixed(1)}px, 0) scale(${(1.02 + sp * 0.04 * m).toFixed(4)})`;
      scenes[1].mid.style.transform = `translate3d(${(lerp(42, -16, sp) * m + mx * 16).toFixed(1)}px, ${(lerp(18, 0, sp) * m + my * 10).toFixed(1)}px, 0)`;
      scenes[1].near.style.transform = `translate3d(${(lerp(10, 95, sp) * m + mx * 26).toFixed(1)}px, ${(my * 12).toFixed(1)}px, 0)`;
    }
    const b2Op = Math.min(easeOut(prog(p, 0.215, 0.255)), 1 - easeOut(prog(p, 0.34, 0.365)));
    applyBeat(beats[2], b2Op, lerp(18, 0, easeOut(prog(p, 0.215, 0.265))));

    // ===== TRANSITION 2 -> 3: VERTICAL OAK BEAM WIPE (0.36 -> 0.42) =====
    if (p >= T2[0] && p <= T2[1]) {
      const wp = easeInOut(prog(p, T2[0], T2[1]));
      const beamY = lerp(72, -72, wp); // bottom -> top
      wipe2.style.visibility = 'visible';
      wipe2.style.transform = `translate3d(0, ${beamY.toFixed(2)}%, 0)`;
      const seam = clamp(50 + beamY, 0, 100);
      scenes[2].el.style.zIndex = 14;
      scenes[2].el.style.clipPath = `inset(${seam.toFixed(2)}% 0 0 0)`;
    } else {
      wipe2.style.visibility = 'hidden';
      if (s3On) {
        scenes[2].el.style.zIndex = 14;
        scenes[2].el.style.clipPath = 'none';
      }
    }

    // ===== SCENE 3: NIVELA (0.36 -> 0.59) =====
    if (s3On) {
      const sp = prog(p, T2[1], T3[0]);
      scenes[2].bg.style.transform = `translate3d(${(lerp(-14, 16, sp) * m + mx * -8).toFixed(1)}px, ${(my * -6).toFixed(1)}px, 0) scale(${(1.02 + sp * 0.04 * m).toFixed(4)})`;
      scenes[2].mid.style.transform = `translate3d(${(lerp(-36, 14, sp) * m + mx * 16).toFixed(1)}px, ${(lerp(18, 0, sp) * m + my * 10).toFixed(1)}px, 0)`;
      scenes[2].near.style.transform = `translate3d(${(lerp(-8, -96, sp) * m + mx * 26).toFixed(1)}px, ${(my * 12).toFixed(1)}px, 0)`;
    }
    const b3Op = Math.min(easeOut(prog(p, 0.415, 0.455)), 1 - easeOut(prog(p, 0.535, 0.562)));
    applyBeat(beats[3], b3Op, lerp(18, 0, easeOut(prog(p, 0.415, 0.465))));

    // ===== TRANSITION 3 -> 4: SYMMETRICAL STUDIO SLIDING DOORS (0.56 -> 0.62) =====
    if (p >= T3[0] && p <= T3[1]) {
      const wp = prog(p, T3[0], T3[1]);
      // First half closes 0 -> 0.5, second half parts 0.5 -> 1.0
      const open = wp < 0.5 ? 1 - easeInOut(wp * 2) : easeInOut((wp - 0.5) * 2);
      const shift = open * 54; // 0% = closed seamlessly, 54% = cleared offscreen
      wipe3L.style.visibility = 'visible';
      wipe3R.style.visibility = 'visible';
      wipe3L.style.transform = `translate3d(${(-shift).toFixed(2)}%, 0, 0)`;
      wipe3R.style.transform = `translate3d(${shift.toFixed(2)}%, 0, 0)`;
    } else {
      wipe3L.style.visibility = 'hidden';
      wipe3R.style.visibility = 'hidden';
    }

    // ===== SCENE 4: ATIEMPO (0.59 -> 0.82) =====
    if (s4On) {
      const sp = prog(p, T3[1], T4[0]);
      scenes[3].el.style.zIndex = 16;
      scenes[3].bg.style.transform = `translate3d(${(lerp(12, -14, sp) * m + mx * -8).toFixed(1)}px, ${(my * -6).toFixed(1)}px, 0) scale(${(1.02 + sp * 0.04 * m).toFixed(4)})`;
      scenes[3].mid.style.transform = `translate3d(${(lerp(36, -14, sp) * m + mx * 16).toFixed(1)}px, ${(lerp(16, 0, sp) * m + my * 10).toFixed(1)}px, 0)`;
      scenes[3].near.style.transform = `translate3d(${(lerp(8, 92, sp) * m + mx * 26).toFixed(1)}px, ${(my * 12).toFixed(1)}px, 0)`;
    }
    const b4Op = Math.min(easeOut(prog(p, 0.618, 0.655)), 1 - easeOut(prog(p, 0.735, 0.762)));
    applyBeat(beats[4], b4Op, lerp(18, 0, easeOut(prog(p, 0.618, 0.665))));

    // ===== TRANSITION 4 -> 5: PURE VERTICAL CAMERA REVEAL (0.76 -> 0.82) =====
    if (p >= T4[0] && p <= T4[1]) {
      const wp = easeInOut(prog(p, T4[0], T4[1]));
      scenes[4].el.style.zIndex = 18;
      scenes[4].el.style.clipPath = `inset(${((1 - wp) * 100).toFixed(2)}% 0 0 0)`;
    } else if (s5On) {
      scenes[4].el.style.zIndex = 18;
      scenes[4].el.style.clipPath = 'none';
    }

    // ===== SCENE 5: WEBS + CONTACTO EN A CORUÑA (0.76 -> 1.00) =====
    if (s5On) {
      const sp = prog(p, T4[1], 1.0);
      scenes[4].bg.style.transform = `translate3d(${(mx * -7).toFixed(1)}px, ${(lerp(14, -14, sp) * m + my * -5).toFixed(1)}px, 0) scale(${(1.02 + sp * 0.04 * m).toFixed(4)})`;
      scenes[4].mid.style.transform = `translate3d(${(mx * 14).toFixed(1)}px, ${(lerp(28, 4, sp) * m + my * 9).toFixed(1)}px, 0)`;
      scenes[4].near.style.transform = `translate3d(${(lerp(8, 86, sp) * m + mx * 24).toFixed(1)}px, ${(my * 12).toFixed(1)}px, 0)`;
    }
    const b5Op = easeOut(prog(p, 0.818, 0.86));
    applyBeat(beats[5], b5Op, lerp(18, 0, easeOut(prog(p, 0.818, 0.87))));
  }

  // Scroll sync
  function onScroll() {
    if (IS_SHOT) return;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetP = clamp(window.scrollY / max);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => render(currentP), { passive: true });

  if (!COARSE && !REDUCED && !IS_SHOT) {
    window.addEventListener('pointermove', e => {
      tpx = (e.clientX / window.innerWidth - 0.5) * 2;
      tpy = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  // Corner brand returns to top
  $('brand-home').addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
  });

  // Native <dialog> wiring
  const modalObra = $('modal-obra');
  const modalAcceso = $('modal-acceso');
  document.querySelectorAll('[data-open-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const which = btn.getAttribute('data-open-modal');
      if (which === 'obra') {
        modalObra.showModal();
      } else {
        if (modalObra.open) modalObra.close();
        const topic = btn.getAttribute('data-topic') || 'Consulta Ener Coruña';
        $('f-topic').value = topic;
        $('modal-acceso-title').textContent = topic;
        $('form-status').hidden = true;
        modalAcceso.showModal();
      }
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('dialog')?.close());
  });

  [modalObra, modalAcceso].forEach(dlg => {
    dlg.addEventListener('click', e => {
      if (e.target === dlg) dlg.close();
    });
  });

  $('contact-form').addEventListener('submit', e => {
    e.preventDefault();
    const topic = $('f-topic').value.trim();
    const name = $('f-name').value.trim();
    const contact = $('f-contact').value.trim();
    const msg = $('f-msg').value.trim();
    const body = `Hola equipo de Ener Coruña,\n\nNombre/Empresa: ${name}\nContacto: ${contact}\nTema: ${topic}\n\n${msg}`;
    const mailto = `mailto:jorge@enercoruna.com?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(body)}`;
    const st = $('form-status');
    st.textContent = 'Solicitud preparada. Abriendo tu cliente de correo para enviarla a jorge@enercoruna.com.';
    st.hidden = false;
    window.location.href = mailto;
  });

  // Warm-decode offscreen 4K layers after Beat 0 boots
  function warmDecodeOthers() {
    document.querySelectorAll('img.layer').forEach(img => {
      if (img.decode) img.decode().catch(() => {});
    });
  }

  function waitForImages(imgs, timeoutMs = 6000) {
    return new Promise(resolve => {
      const pending = imgs.filter(i => !(i.complete && i.naturalWidth > 0));
      if (!pending.length) { resolve(); return; }
      let left = pending.length;
      const done = () => { if (--left <= 0) resolve(); };
      pending.forEach(i => {
        i.addEventListener('load', done, { once: true });
        i.addEventListener('error', done, { once: true });
      });
      setTimeout(resolve, timeoutMs);
    });
  }

  if (IS_SHOT) {
    loader.style.display = 'none';
    currentP = targetP;
    render(currentP);
    const visibleImgs = Array.from(document.querySelectorAll('img.layer')).filter(img => {
      const sc = img.closest('.scene');
      return (!sc || sc.style.visibility !== 'hidden') && img.style.visibility !== 'hidden';
    });
    Promise.all([waitForImages(visibleImgs), document.fonts.ready]).then(() => {
      render(currentP);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        document.body.id = 'screenshot-ready';
      }));
    });
  } else {
    render(0);
    const beat0Imgs = [scenes[0].bg, scenes[0].mid, scenes[0].near];
    waitForImages(beat0Imgs, 3500).then(() => {
      loader.classList.add('hidden');
      setTimeout(() => { loader.style.display = 'none'; warmDecodeOthers(); }, 460);
    });
    function tick() {
      const ease = REDUCED ? 1 : 0.14;
      currentP += (targetP - currentP) * ease;
      px += (tpx - px) * 0.1;
      py += (tpy - py) * 0.1;
      render(currentP);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
})();
