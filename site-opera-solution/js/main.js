/* Opéra Solution · LynX® Connect — film piloté par le défilement */
(() => {
  'use strict';

  /* ===== CONFIGURATION =====
     Adresse qui reçoit les demandes de rendez-vous. Vide = mode démonstration
     (le formulaire affiche une confirmation sans rien envoyer). */
  const CONTACT_EMAIL = '';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Menu ---------- */
  const burger = $('.burger'), nav = $('#nav');
  burger.addEventListener('click', () => burger.setAttribute('aria-expanded', nav.classList.toggle('is-open')));
  $$('#nav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', false); }));

  /* ---------- Apparitions ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  $$('.rv').forEach(el => io.observe(el));

  /* ================= LE FILM ================= */
  const film = $('#film');
  const scene = $('#scene');
  const sticky = $('.film__sticky');
  const N = 9;
  const CHAPTERS = ['Prologue', 'Chapitre 1 · L\'appel', 'Chapitre 2 · La lumière', 'Chapitre 3 · Le bon soignant', 'Chapitre 4 · Le bon matériel',
    'Chapitre 5 · Le bon chemin', 'Chapitre 6 · La prise en charge', 'Chapitre 7 · La liberté protégée', 'Épilogue'];
  const NOTIF = [
    null,
    ['alert', 'Appel · Chambre 1.03', '1ᵉʳ étage · la patiente demande de l\'aide'],
    ['alert', 'Appel · Chambre 1.03', 'Voyant de porte allumé'],
    ['alert', 'Pour vous · Chambre 1.03', 'Reçu directement sur votre téléphone'],
    ['info', 'Lève-personne disponible', 'Salle de soins · rez-de-chaussée'],
    ['info', 'Suivez la lumière', 'Chambre 1.03 · 1ᵉʳ étage'],
    ['ok', 'Appel pris en charge', 'Chambre 1.03 · tout va bien'],
    ['warn', 'Résident · porte de l\'unité', 'Porte fermée, il est raccompagné en douceur'],
    null
  ];
  // Mouvement lent de chaque plan photo : [zoom départ, zoom fin, décalage x %, décalage y %]
  const KB = [[1.02, 1.16, 0, 1.5], [1.05, 1.2, 2, 0], [1.04, 1.16, -2, 0], [1.04, 1.16, 1.5, -.5], [1.04, 1.16, -2, 0],
    [1.03, 1.22, 0, -1], [1.05, 1.15, 1, 0], [1.04, 1.16, -2, 0], [1.02, 1.12, 0, 1]];
  // Caméra de la scène dessinée si les photos manquent : centre x, centre y, largeur visible
  const CAM = [[800, 470, 1500], [800, 520, 520], [830, 480, 780], [1000, 640, 1000], [690, 720, 620], null, [810, 510, 560], [1110, 280, 720], [800, 480, 1560]];

  if (film && scene) {
    const frames = $$('.frame');
    const flashRed = $('#flashRed'), flashGreen = $('#flashGreen');
    const chap = $('#chap'), tc = $('#tc'), scrub = $('#scrub'), fill = $('#scrubFill');
    const subs = $$('.sub'), notif = $('#notif'), nT = $('#nT'), nS = $('#nS');
    const cardStart = $('#cardStart'), cardEnd = $('#cardEnd');
    const nurse = $('#nurse'), res = $('#res'), cab = $('#cab'), cables = $('#cables'), comet = $('#comet'), sig = $('#sig');
    const guide = $('#guide1'), cones = $$('.cone', scene);
    const sigLen = sig.getTotalLength(), guideLen = guide.getTotalLength();
    guide.style.strokeDasharray = guideLen; guide.style.strokeDashoffset = guideLen;

    /* Étoiles */
    const stars = $('#stars'), NS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 170; i++) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', (-600 + Math.random() * 2800).toFixed(1));
      c.setAttribute('cy', (-500 + Math.random() * 1180).toFixed(1));
      c.setAttribute('r', (Math.random() * 1.3 + .3).toFixed(2));
      c.setAttribute('fill', '#fff');
      c.setAttribute('opacity', (Math.random() * .7 + .25).toFixed(2));
      c.setAttribute('class', 'star');
      c.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
      stars.appendChild(c);
    }

    /* Photos disponibles : la scène dessinée devient le plan en direct.
       Sinon, elle passe en plein écran avec sa propre caméra. */
    let photos = false;
    const first = frames[0] && frames[0].querySelector('img');
    const usePhotos = ok => {
      photos = ok;
      sticky.classList.toggle('has-frames', ok);
      if (ok) scene.setAttribute('viewBox', '150 20 1300 845');
      else frames.forEach(f => f.classList.add('missing'));
    };
    frames.forEach(f => f.querySelector('img').addEventListener('error', () => f.classList.add('missing')));
    if (first) {
      if (first.complete) usePhotos(first.naturalWidth > 0);
      first.addEventListener('load', () => usePhotos(true));
      first.addEventListener('error', () => usePhotos(false));
    }
    // Précharge les plans suivants dès que le film approche
    const preload = () => frames.forEach(f => { const i = f.querySelector('img'); i.loading = 'eager'; });
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { preload(); o.disconnect(); } }, { rootMargin: '600px' }).observe(film);

    /* Repères de chapitres */
    CHAPTERS.forEach((label, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.left = (i / (N - 1) * 100) + '%';
      b.innerHTML = '<span>' + label + '</span>';
      b.setAttribute('aria-label', label);
      b.addEventListener('click', () => {
        const top = film.getBoundingClientRect().top + scrollY;
        const range = film.offsetHeight - sticky.offsetHeight;
        scrollTo({ top: top + range * ((i + (i ? .35 : 0)) / N), behavior: reduce ? 'auto' : 'smooth' });
      });
      scrub.appendChild(b);
    });
    const ticks = $$('button', scrub);

    /* Personnages : la marche suit le défilement */
    const setFig = (g, x, y, dir, walk) => {
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${dir} 1)`);
      const a = walk ? Math.sin(x * .085) * 24 : 0;
      const lf = $('.legF', g), lb = $('.legB', g), ab = $('.armB', g), af = $('.armF', g);
      lf && lf.setAttribute('transform', `rotate(${a.toFixed(1)} 0 -56)`);
      lb && lb.setAttribute('transform', `rotate(${(-a).toFixed(1)} 0 -56)`);
      ab && ab.setAttribute('transform', `rotate(${(a * .7).toFixed(1)} 0 -96)`);
      if (af && g === res) af.setAttribute('transform', `rotate(${(-a * .5).toFixed(1)} 0 -96)`);
    };
    const nursePos = (s, t) => {
      if (s < 4) return [1100, 820, 1, false];
      if (s === 4) { const k = clamp((t - .3) / .6); return [lerp(1100, 1348, k), 820, 1, k > 0 && k < 1]; }
      if (s === 5) {
        if (t < .3) return [1348, lerp(820, 600, ease(t / .3)), -1, false];
        const k = clamp((t - .3) / .62); return [lerp(1348, 840, k), 600, -1, k < 1];
      }
      return [840, 600, -1, false];
    };
    const resPos = (s, t) => {
      if (s < 7) return [905, 372, 1, false];
      if (s === 7) {
        if (t < .5) return [lerp(905, 1196, t / .5), 372, 1, true];
        if (t < .68) return [1196, 372, 1, false];
        const k = clamp((t - .68) / .32); return [lerp(1196, 1090, k), 372, -1, k < 1];
      }
      return [1090, 372, -1, false];
    };

    let lastStep = -1, cam = null, running = false;
    const camTarget = (s, t, nx, ny) => {
      const c = s === 5 ? [nx, ny - 90, 760] : CAM[s];
      const ni = Math.min(N - 1, s + 1);
      const nxt = ni === 5 ? [1348, 730, 760] : CAM[ni];
      const k = s === N - 1 ? 0 : ease(clamp((t - .7) / .3));
      return [lerp(c[0], nxt[0], k), lerp(c[1], nxt[1], k), lerp(c[2], nxt[2], k)];
    };

    const render = () => {
      const r = film.getBoundingClientRect();
      const range = film.offsetHeight - sticky.offsetHeight;
      const prog = clamp(-r.top / range);
      const f = prog * N;
      const s = Math.min(N - 1, Math.floor(f));
      const t = clamp(f - s);
      const now = performance.now();

      /* Plans photo : fondus enchaînés et mouvement de caméra lent */
      if (photos) frames.forEach((fr, k) => {
        const inn = k === 0 ? 1 : sstep(k - .18, k, f);
        const out = k === N - 1 ? 0 : sstep(k + 1, k + 1.02, f);
        const o = inn * (1 - out);
        fr.style.opacity = o.toFixed(3);
        if (o > 0) {
          const loc = clamp((f - k + .18) / 1.2), kb = KB[k];
          fr.style.transform = `scale(${lerp(kb[0], kb[1], loc).toFixed(4)}) translate(${(kb[2] * loc).toFixed(2)}%, ${(kb[3] * loc).toFixed(2)}%)`;
        }
      });
      flashRed.style.opacity = (s >= 1 && s <= 3) ? (.5 + .5 * Math.sin(now / 280)).toFixed(2) : 0;
      flashGreen.style.opacity = s === 6 ? 1 : 0;

      /* Scène dessinée : états */
      const cl = scene.classList;
      cl.toggle('f-call', s >= 1 && s <= 5);
      cl.toggle('f-alarm', s >= 2 && s <= 5);
      cl.toggle('f-signal', s === 3);
      cl.toggle('f-phone', s >= 3 && s <= 5);
      cl.toggle('f-assets', s === 4);
      cl.toggle('f-done', s >= 6);
      cl.toggle('f-lock', (s === 7 && t > .42) || s === 8);
      cl.toggle('f-back', (s === 7 && t > .66) || s === 8);
      if (s === 3) { const pt = sig.getPointAtLength(sigLen * ease(clamp(t / .8))); comet.setAttribute('transform', `translate(${pt.x} ${pt.y})`); }

      const [nx, ny, nd, nw] = nursePos(s, t);
      setFig(nurse, nx, ny, nd, nw);
      const cabY = (s === 5 && t < .3) ? ny - 820 : (s >= 5 ? -220 : 0);
      cab.setAttribute('transform', `translate(0 ${cabY.toFixed(1)})`);
      cables.setAttribute('d', `M1340 176 V${(630 + cabY).toFixed(1)} M1356 176 V${(630 + cabY).toFixed(1)}`);
      const [rx, ry, rd, rw] = resPos(s, t);
      setFig(res, rx, ry, rd, rw);

      let g = 0;
      if (s === 5) g = clamp((1300 - nx + 120) / 480); else if (s === 6) g = 1;
      guide.style.strokeDashoffset = (guideLen * (1 - g)).toFixed(1);
      guide.style.opacity = s === 5 || s === 6 ? 1 : 0;
      cones.forEach(c => c.classList.toggle('on', (s === 5 && t > .3 && nx < +c.dataset.x + 160) || (s === 6 && c.dataset.x === '810')));

      /* Caméra de la scène dessinée (repli plein écran) */
      if (!photos) {
        const [tx, ty, tw] = camTarget(s, t, nx, ny);
        if (!cam || reduce) cam = [tx, ty, tw];
        else for (let i = 0; i < 3; i++) cam[i] += ([tx, ty, tw][i] - cam[i]) * .085;
        const W = sticky.clientWidth, H = sticky.clientHeight, A = W / H;
        let vw = cam[2] * (A < 1 ? .62 : 1), vh = vw / A;
        if (vh < cam[2] * .5) { vh = cam[2] * .5; vw = vh * A; }
        const sw = reduce ? 0 : vw / 1600, sec = now / 1000;
        const cx = cam[0] + Math.sin(sec * .5) * 4 * sw;
        const cy = cam[1] + Math.cos(sec * .4) * 3 * sw + (A < 1 ? vh * .06 : 0);
        scene.setAttribute('viewBox', `${(cx - vw / 2).toFixed(1)} ${(cy - vh / 2).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`);
      }

      /* Interface du film */
      fill.style.setProperty('--p', prog.toFixed(4));
      const secs = 22 * 3600 + 47 * 60 + Math.round(prog * 170);
      tc.textContent = [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60].map(v => String(v).padStart(2, '0')).join(':');
      cardStart.classList.toggle('off', f > .45);
      cardEnd.classList.toggle('on', s === N - 1 && t > .2);
      sticky.classList.toggle('intro', f <= .45);
      sticky.classList.toggle('outro', s === N - 1 && t > .2);
      document.body.classList.toggle('film-playing', r.top < 0 && r.bottom > innerHeight);

      if (s !== lastStep) {
        lastStep = s;
        chap.textContent = CHAPTERS[s];
        ticks.forEach((b, i) => b.classList.toggle('on', i <= s));
        subs.forEach(p => p.classList.toggle('on', +p.dataset.s === s));
        const m = NOTIF[s];
        if (m) {
          notif.dataset.tone = m[0]; nT.textContent = m[1]; nS.textContent = m[2];
          notif.classList.add('on'); notif.classList.remove('bump'); void notif.offsetWidth; notif.classList.add('bump');
        } else notif.classList.remove('on');
      }
    };

    const loop = () => { if (!running) return; render(); requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
      if (running) requestAnimationFrame(loop);
    }, { rootMargin: '100px' }).observe(film);
    render();
  }

  /* ---------- Formulaire de rendez-vous ---------- */
  const form = $('#rdvForm');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    $$('[required]', form).forEach(el => {
      const bad = el.type === 'checkbox' ? !el.checked : !el.value.trim();
      (el.type === 'checkbox' ? el.closest('.consent') : el.closest('.field')).classList.toggle('err', bad);
      if (bad && ok) { el.focus(); ok = false; }
    });
    const mail = $('#f-mail');
    if (mail.value && !/^\S+@\S+\.\S+$/.test(mail.value)) { mail.closest('.field').classList.add('err'); if (ok) mail.focus(); ok = false; }
    if (!ok) return;
    const d = new FormData(form);
    const body = [
      'Demande de rendez-vous LynX® Connect',
      'Format : ' + d.get('type') + ' · ' + d.get('moment'),
      'Nom : ' + d.get('nom'), 'Établissement : ' + d.get('etablissement'),
      'Téléphone : ' + d.get('telephone'), 'E-mail : ' + (d.get('email') || '-'),
      'Message : ' + (d.get('message') || '-')
    ].join('\n');
    if (CONTACT_EMAIL) {
      location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Rendez-vous LynX® Connect · ' + d.get('etablissement')) + '&body=' + encodeURIComponent(body);
      $('.form__okmsg', form).textContent = 'Votre messagerie s\'ouvre avec la demande pré-remplie. Nous vous rappelons très vite.';
    } else {
      $('.form__okmsg', form).textContent = 'Mode démonstration : aucune donnée n\'a été envoyée. Pour un rendez-vous immédiat, appelez le 0 805 294 294.';
    }
    form.classList.add('sent');
  });

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
