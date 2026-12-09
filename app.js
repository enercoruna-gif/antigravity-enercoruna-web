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
  const thumb = $('scroll-thumb');
  const navJumps = Array.from(document.querySelectorAll('.nav-jump'));
  const scenes = [1, 2, 3, 4, 5].map(i => ({
    el: $(`scene-${i}`),
    bg: $(`s${i}-scene`),
    mid: $(`s${i}-mid`),
    near: $(`s${i}-near`)
  }));
  const beats = [1, 2, 3, 4, 5].map(i => $(`beat-${i}`));
  const wipe1 = $('wipe-1'), wipe2 = $('wipe-2'), wipe3 = $('wipe-3');

  const T1 = [0.16, 0.22]; // Hero -> Obra Clara (lateral cobalt wipe)
  const T2 = [0.36, 0.42]; // Obra Clara -> Atiempo (vertical navy wipe)
  const T3 = [0.56, 0.62]; // Atiempo -> Nivela (lateral paper wipe)
  const T4 = [0.76, 0.82]; // Nivela -> Webs & Precios (vertical reveal)

  let targetP = qs.has('p') ? clamp(parseFloat(qs.get('p')) || 0) : 0;
  let currentP = targetP;
  let px = 0, py = 0, tpx = 0, tpy = 0;

  function setScene(idx, on) {
    const s = scenes[idx];
    s.el.style.visibility = on ? 'visible' : 'hidden';
    if (!on) s.el.style.clipPath = 'none';
  }

  function applyBeat(el, op, dy, centered = false) {
    const vis = op > 0.01;
    el.style.visibility = vis ? 'visible' : 'hidden';
    el.style.opacity = op.toFixed(3);
    el.classList.toggle('active', op > 0.55);
    if (window.innerWidth <= 760) return;
    if (centered) {
      el.style.transform = REDUCED ? 'translate(-50%, -48%)' : `translate(-50%, calc(-48% + ${dy.toFixed(1)}px))`;
    } else {
      el.style.transform = REDUCED ? 'translateY(-50%)' : `translateY(calc(-50% + ${dy.toFixed(1)}px))`;
    }
  }

  function render(p) {
    p = clamp(p);
    const m = REDUCED ? 0 : 1;
    const mx = (REDUCED || COARSE || IS_SHOT) ? 0 : px;
    const my = (REDUCED || COARSE || IS_SHOT) ? 0 : py;

    // Header appears once user scrolls past hero cover
    const showHeader = p > 0.05;
    header.classList.toggle('visible', showHeader);
    header.classList.toggle('on-dark', p >= 0.39 && p < 0.59);
    if (showHeader) header.removeAttribute('inert');
    else header.setAttribute('inert', '');

    // Highlight active nav item
    const activeIdx = p < 0.39 ? 0 : p < 0.59 ? 1 : p < 0.79 ? 2 : 3;
    navJumps.forEach((b, i) => b.classList.toggle('active', showHeader && i === activeIdx));

    // Progress rail thumb
    if (thumb) thumb.style.transform = `translateY(${(p * 316).toFixed(1)}%)`;

    const s1On = p < T1[1];
    const s2On = p >= T1[0] && p < T2[1];
    const s3On = p >= T2[0] && p < T3[1];
    const s4On = p >= T3[0] && p < T4[1];
    const s5On = p >= T4[0];

    setScene(0, s1On); setScene(1, s2On); setScene(2, s3On); setScene(3, s4On); setScene(4, s5On);

    // ===== SCENE 1: HERO =====
    if (s1On) {
      const sp = prog(p, 0, T1[1]);
      scenes[0].el.style.zIndex = 10;
      scenes[0].bg.style.transform = `translate3d(${(mx * -10).toFixed(1)}px, ${(lerp(0, -28, sp) * m + my * -8).toFixed(1)}px, 0) scale(${(1 + sp * 0.04 * m).toFixed(4)})`;
      scenes[0].mid.style.transform = `translate3d(${(lerp(0, 60, sp) * m + mx * 18).toFixed(1)}px, ${(lerp(0, -34, sp) * m + my * 12).toFixed(1)}px, 0) scale(${(1 + sp * 0.06 * m).toFixed(4)})`;
      scenes[0].near.style.transform = `translate3d(${(lerp(0, 120, sp) * m + mx * 30).toFixed(1)}px, ${(lerp(0, -68, sp) * m + my * 18).toFixed(1)}px, 0)`;
    }
    const b1Op = 1 - easeOut(prog(p, 0.11, 0.165));
    applyBeat(beats[0], b1Op, lerp(0, -26, prog(p, 0.10, 0.165)));

    // ===== T1: COBALT LATERAL WIPE =====
    if (p >= T1[0] && p <= T1[1]) {
      const wp = easeInOut(prog(p, T1[0], T1[1]));
      const x = lerp(70, -70, wp);
      wipe1.style.visibility = 'visible';
      wipe1.style.transform = `translate3d(${x.toFixed(2)}%, 0, 0)`;
      scenes[1].el.style.zIndex = 12;
      scenes[1].el.style.clipPath = `inset(0 0 0 ${clamp(50 + x, 0, 100).toFixed(2)}%)`;
    } else {
      wipe1.style.visibility = 'hidden';
      if (s2On) { scenes[1].el.style.zIndex = 12; scenes[1].el.style.clipPath = 'none'; }
    }

    // ===== SCENE 2: OBRA CLARA =====
    if (s2On) {
      const sp = prog(p, T1[1], T2[0]);
      scenes[1].bg.style.transform = `translate3d(${(mx * -8).toFixed(1)}px, ${(lerp(12, -16, sp) * m + my * -6).toFixed(1)}px, 0)`;
      scenes[1].mid.style.transform = `translate3d(${(lerp(36, -14, sp) * m + mx * 16).toFixed(1)}px, ${(lerp(14, -10, sp) * m + my * 10).toFixed(1)}px, 0)`;
      scenes[1].near.style.transform = `translate3d(${(lerp(72, -26, sp) * m + mx * 28).toFixed(1)}px, ${(lerp(24, -18, sp) * m + my * 16).toFixed(1)}px, 0)`;
    }
    const b2Op = Math.min(easeOut(prog(p, 0.215, 0.255)), 1 - easeOut(prog(p, 0.34, 0.365)));
    applyBeat(beats[1], b2Op, lerp(20, 0, easeOut(prog(p, 0.215, 0.265))));

    // ===== T2: NAVY VERTICAL WIPE =====
    if (p >= T2[0] && p <= T2[1]) {
      const wp = easeInOut(prog(p, T2[0], T2[1]));
      const y = lerp(70, -70, wp);
      wipe2.style.visibility = 'visible';
      wipe2.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0)`;
      scenes[2].el.style.zIndex = 14;
      scenes[2].el.style.clipPath = `inset(${clamp(50 + y, 0, 100).toFixed(2)}% 0 0 0)`;
    } else {
      wipe2.style.visibility = 'hidden';
      if (s3On) { scenes[2].el.style.zIndex = 14; scenes[2].el.style.clipPath = 'none'; }
    }

    // ===== SCENE 3: ATIEMPO (NAVY) =====
    if (s3On) {
      const sp = prog(p, T2[1], T3[0]);
      scenes[2].bg.style.transform = `translate3d(${(mx * -8).toFixed(1)}px, ${(lerp(12, -16, sp) * m + my * -6).toFixed(1)}px, 0)`;
      scenes[2].mid.style.transform = `translate3d(${(lerp(-36, 14, sp) * m + mx * 16).toFixed(1)}px, ${(lerp(14, -10, sp) * m + my * 10).toFixed(1)}px, 0)`;
      scenes[2].near.style.transform = `translate3d(${(lerp(-70, 24, sp) * m + mx * 28).toFixed(1)}px, ${(lerp(24, -18, sp) * m + my * 16).toFixed(1)}px, 0)`;
    }
    const b3Op = Math.min(easeOut(prog(p, 0.415, 0.455)), 1 - easeOut(prog(p, 0.54, 0.565)));
    applyBeat(beats[2], b3Op, lerp(20, 0, easeOut(prog(p, 0.415, 0.465))));

    // ===== T3: PAPER LATERAL WIPE =====
    if (p >= T3[0] && p <= T3[1]) {
      const wp = easeInOut(prog(p, T3[0], T3[1]));
      const x = lerp(70, -70, wp);
      wipe3.style.visibility = 'visible';
      wipe3.style.transform = `translate3d(${x.toFixed(2)}%, 0, 0)`;
      scenes[3].el.style.zIndex = 16;
      scenes[3].el.style.clipPath = `inset(0 0 0 ${clamp(50 + x, 0, 100).toFixed(2)}%)`;
    } else {
      wipe3.style.visibility = 'hidden';
      if (s4On) { scenes[3].el.style.zIndex = 16; scenes[3].el.style.clipPath = 'none'; }
    }

    // ===== SCENE 4: NIVELA + APPS =====
    if (s4On) {
      const sp = prog(p, T3[1], T4[0]);
      scenes[3].bg.style.transform = `translate3d(${(mx * -8).toFixed(1)}px, ${(lerp(12, -16, sp) * m + my * -6).toFixed(1)}px, 0)`;
      scenes[3].mid.style.transform = `translate3d(${(lerp(34, -14, sp) * m + mx * 16).toFixed(1)}px, ${(lerp(14, -10, sp) * m + my * 10).toFixed(1)}px, 0)`;
      scenes[3].near.style.transform = `translate3d(${(lerp(66, -24, sp) * m + mx * 26).toFixed(1)}px, ${(lerp(24, -16, sp) * m + my * 14).toFixed(1)}px, 0)`;
    }
    const b4Op = Math.min(easeOut(prog(p, 0.615, 0.655)), 1 - easeOut(prog(p, 0.74, 0.765)));
    applyBeat(beats[3], b4Op, lerp(20, 0, easeOut(prog(p, 0.615, 0.665))));

    // ===== T4: VERTICAL REVEAL INTO FINALE =====
    if (p >= T4[0] && p <= T4[1]) {
      const wp = easeInOut(prog(p, T4[0], T4[1]));
      scenes[4].el.style.zIndex = 18;
      scenes[4].el.style.clipPath = `inset(${((1 - wp) * 100).toFixed(2)}% 0 0 0)`;
    } else if (s5On) {
      scenes[4].el.style.zIndex = 18;
      scenes[4].el.style.clipPath = 'none';
    }

    // ===== SCENE 5: FINALE =====
    if (s5On) {
      const sp = prog(p, T4[1], 1.0);
      scenes[4].bg.style.transform = `translate3d(${(mx * -6).toFixed(1)}px, ${(lerp(12, -10, sp) * m + my * -5).toFixed(1)}px, 0)`;
      scenes[4].mid.style.transform = `translate3d(${(mx * 12).toFixed(1)}px, ${(lerp(26, 0, sp) * m + my * 8).toFixed(1)}px, 0)`;
    }
    const b5Op = easeOut(prog(p, 0.818, 0.86));
    applyBeat(beats[4], b5Op, lerp(22, 0, easeOut(prog(p, 0.818, 0.87))), true);
  }

  function jumpTo(p) {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: Math.round(clamp(p) * max), behavior: REDUCED ? 'auto' : 'smooth' });
  }

  $('brand-home').addEventListener('click', e => { e.preventDefault(); jumpTo(0); });
  navJumps.forEach(btn => btn.addEventListener('click', () => jumpTo(parseFloat(btn.dataset.jump))));

  window.addEventListener('scroll', () => {
    if (IS_SHOT) return;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetP = clamp(window.scrollY / max);
  }, { passive: true });
  window.addEventListener('resize', () => render(currentP), { passive: true });

  if (!COARSE && !REDUCED && !IS_SHOT) {
    window.addEventListener('pointermove', e => {
      tpx = (e.clientX / window.innerWidth - 0.5) * 2;
      tpy = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  // Dialogs
  const modalContacto = $('modal-contacto');
  const modalHerr = $('modal-herramientas');
  document.querySelectorAll('[data-open-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-modal');
      if (id === 'herramientas') { modalHerr.showModal(); return; }
      const topic = btn.getAttribute('data-topic') || 'Cuéntanos qué necesita tu negocio';
      $('modal-title').textContent = topic;
      if (!$('f-msg').value) $('f-msg').placeholder = topic;
      modalContacto.showModal();
    });
  });
  document.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => b.closest('dialog')?.close()));
  [modalContacto, modalHerr].forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  function buildMessage() {
    const name = $('f-name').value.trim() || 'Hola';
    const sec = $('f-sector').value;
    const msg = $('f-msg').value.trim() || $('modal-title').textContent;
    return `Hola Jorge, soy ${name} (${sec}). ${msg}`;
  }
  $('contact-form').addEventListener('submit', e => {
    e.preventDefault();
    window.open(`https://wa.me/34608176024?text=${encodeURIComponent(buildMessage())}`, '_blank', 'noopener');
    modalContacto.close();
  });
  $('btn-send-mail').addEventListener('click', () => {
    window.location.href = `mailto:jorge@enercoruna.com?subject=${encodeURIComponent('Consulta desde enercoruna.com')}&body=${encodeURIComponent(buildMessage())}`;
    modalContacto.close();
  });

  if (IS_SHOT) {
    loader.style.display = 'none';
    currentP = targetP;
    render(currentP);
    document.fonts.ready.then(() => {
      render(currentP);
      requestAnimationFrame(() => requestAnimationFrame(() => { document.body.id = 'screenshot-ready'; }));
    });
  } else {
    render(0);
    setTimeout(() => { loader.classList.add('hidden'); setTimeout(() => loader.style.display = 'none', 380); }, 180);
    function tick() {
      currentP += (targetP - currentP) * (REDUCED ? 1 : 0.14);
      px += (tpx - px) * 0.1;
      py += (tpy - py) * 0.1;
      render(currentP);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
})();
