/* Opéra Solution — LynX® Connect · interactions & animations au défilement */
(() => {
  'use strict';

  /* ===== CONFIGURATION =====
     Adresse qui reçoit les demandes de démo. Laisser vide = mode démonstration
     (le formulaire affiche une confirmation sans rien envoyer). */
  const CONTACT_EMAIL = '';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Menu mobile ---------- */
  const burger = $('.burger'), nav = $('#nav');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('#nav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', false); }));

  /* ---------- Apparition au défilement ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .14, rootMargin: '0px 0px -40px 0px' });
  $$('.rv').forEach(el => io.observe(el));

  /* ---------- Compteurs ---------- */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, end = +el.dataset.count, t0 = performance.now();
    const tick = now => {
      const p = clamp((now - t0) / 1200);
      el.textContent = Math.round(end * ease(p));
      if (p < 1) requestAnimationFrame(tick);
    };
    if (!reduce) requestAnimationFrame(tick);
    cio.unobserve(el);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* ==========================================================
     VISITE GUIDÉE : centre de soins animé par le défilement
     ========================================================== */
  const scrolly = $('.scrolly');
  const stage = $('.stage');
  const beats = $$('.beat');
  const N = beats.length;
  const SVGNS = 'http://www.w3.org/2000/svg';

  // LED de guidage dans les couloirs
  const mkLeds = (id, y) => {
    const g = $('#' + id);
    for (let x = 90; x <= 655; x += 28) {
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 3.5);
      g.appendChild(c);
    }
    return $$('circle', g);
  };
  const leds1 = mkLeds('leds1', 372);
  const leds2 = mkLeds('leds2', 204);

  const nursePath = $('#nursePath');
  const nurse = $('.nurse2');
  const resident = $('.resident');
  const L = nursePath.getTotalLength();
  const LAST = 52;            // dernier segment : entrée dans la chambre
  const LA = L - LAST;

  const phone = $('.phone');
  const msgs = [
    ['', 'Système opérationnel', 'Tous les nœuds LynX® sont connectés'],
    ['alert', 'Appel · Chambre 1.03', 'Bouton sans fil · Wi-Fi (secours Bluetooth)'],
    ['alert', 'Voyant de porte allumé', 'État de la chambre 1.03 : appel en cours'],
    ['alert', 'Pour vous : Ch. 1.03', 'Aide-soignante du secteur · escalade si non prise'],
    ['', 'Itinéraire vers Ch. 1.03', 'Localisée en temps réel · RDC → 1er étage'],
    ['amber', 'Pompe à perfusion', 'Localisée : chambre 1.01, 1er étage'],
    ['alert', 'Unité protégée · 2e', 'Résident à la sortie · porte verrouillée'],
    ['ok', 'Présence soignant · Ch. 1.03', 'Appel acquitté et tracé']
  ];

  // points de navigation
  const dotsBox = $('.dots');
  const dots = beats.map((b, i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.setAttribute('aria-label', 'Étape ' + (i + 1) + ' : ' + $('h2', b).textContent);
    d.addEventListener('click', () => {
      const total = scrolly.offsetHeight - innerHeight;
      scrollTo({ top: scrolly.offsetTop + total * ((i + .35) / N), behavior: reduce ? 'auto' : 'smooth' });
    });
    dotsBox.appendChild(d);
    return d;
  });

  let lastStep = -1;
  const setFlag = (name, on) => stage.classList.toggle('f-' + name, on);

  function renderScene(step, t) {
    if (step !== lastStep) {
      beats.forEach((b, i) => {
        b.classList.toggle('is-on', i === step);
        b.classList.toggle('is-past', i < step);
      });
      stage.dataset.step = step;
      const [tone, title, sub] = msgs[step];
      phone.dataset.tone = tone;
      $('.phone__title', phone).textContent = title;
      $('.phone__sub', phone).textContent = sub;
      phone.classList.remove('bump'); void phone.offsetWidth; phone.classList.add('bump');
      lastStep = step;
    }
    dots.forEach((d, i) => d.style.setProperty('--f', i < step ? 1 : i === step ? t : 0));

    setFlag('call', step >= 1 && step <= 6);
    setFlag('door', step >= 2 && step <= 6);
    setFlag('sig', step === 3);
    setFlag('route', step === 4);
    setFlag('assets', step === 5);
    setFlag('fugue', step === 6);
    setFlag('lock', step === 6 && t > .55);
    setFlag('done', step === 7);

    // soignante
    let dist = 0;
    if (step === 4) dist = LA * ease(clamp(t * 1.15));
    else if (step === 5 || step === 6) dist = LA;
    else if (step === 7) dist = LA + LAST * ease(clamp(t * 1.8));
    const p = nursePath.getPointAtLength(dist);
    nurse.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);

    // guidage lumineux du 1er étage : la lumière précède la soignante
    const reach = step === 4 ? 655 - 175 * clamp(t * 3) : 9999;
    leds1.forEach(c => {
      const x = +c.getAttribute('cx');
      c.classList.toggle('on', step === 4 && x >= 480 && x >= reach);
    });

    // unité protégée : zone de vie, résident qui s'approche de la sortie
    leds2.forEach(c => c.classList.toggle('soft', step === 6 && +c.getAttribute('cx') < 626));
    let rx = 300;
    if (step === 6) rx = 300 + 330 * ease(clamp(t / .6));
    else if (step === 7) rx = 630 - 150 * ease(clamp(t * 2));
    resident.setAttribute('transform', `translate(${rx.toFixed(1)} 224)`);
  }

  /* ---------- Boucle de défilement ---------- */
  const bar = $('.scrollbar');
  const plan = $('.parallax');
  const flow = $('.flowchart');
  const timeline = $('.timeline');
  const tls = $$('.tl');

  const progressOf = (el, startFrac = .85, endFrac = .35) => {
    const r = el.getBoundingClientRect();
    return clamp((innerHeight * startFrac - r.top) / (r.height + innerHeight * (startFrac - endFrac)));
  };

  let ticking = false;
  function onScroll() {
    ticking = false;
    const doc = document.documentElement;
    bar.style.setProperty('--sp', clamp(scrollY / (doc.scrollHeight - innerHeight)));

    // visite guidée
    const r = scrolly.getBoundingClientRect();
    const total = r.height - innerHeight;
    const p = clamp(-r.top / total);
    const f = p * N;
    const step = Math.min(N - 1, Math.floor(f));
    renderScene(step, step === N - 1 && p >= 1 ? 1 : f - step);

    if (!reduce) {
      if (plan && scrollY < innerHeight * 1.2) plan.style.transform = `translateY(${scrollY * .08}px)`;
      flow.style.setProperty('--fp', progressOf(flow, .8, .45).toFixed(3));
    }
    const tp = progressOf(timeline, .8, .4);
    timeline.style.setProperty('--tl', tp.toFixed(3));
    tls.forEach((el, i) => el.classList.toggle('done', tp >= i / (tls.length - 1) - .01));
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Onglets des modules ---------- */
  const tabs = $$('.tab');
  const showTab = tab => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      const panel = $('#' + t.getAttribute('aria-controls'));
      panel.hidden = !on;
      panel.classList.toggle('is-on', on);
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showTab(t));
    t.addEventListener('keydown', e => {
      const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return;
      const n = tabs[(i + k + tabs.length) % tabs.length];
      n.focus(); showTab(n);
    });
  });

  /* ---------- Bénéfices par profil ---------- */
  const segs = $$('.seg button');
  segs.forEach(b => b.addEventListener('click', () => {
    segs.forEach(s => s.setAttribute('aria-selected', s === b));
    $$('.bgrid').forEach(g => {
      const on = g.dataset.bp === b.dataset.b;
      g.hidden = !on; g.classList.toggle('is-on', on);
    });
  }));

  /* ---------- Diagnostic express ---------- */
  const qf = $('#quizForm');
  const qsteps = $$('.qstep', qf);
  const prev = $('[data-prev]', qf), next = $('[data-next]', qf);
  const prog = $('.progress i');
  const result = $('.result', qf), stepsNav = $('.qnav--steps', qf);
  let qi = 0;

  const answered = i => $$('input', qsteps[i]).some(x => x.checked);
  const qRender = () => {
    qsteps.forEach((s, i) => s.classList.toggle('is-on', i === qi));
    prev.disabled = qi === 0;
    next.disabled = !answered(qi);
    next.firstChild.textContent = qi === qsteps.length - 1 ? 'Voir ma recommandation ' : 'Suivant ';
    prog.style.width = (qi / qsteps.length) * 100 + '%';
  };
  qf.addEventListener('change', () => { next.disabled = !answered(qi); });
  prev.addEventListener('click', () => { qi--; qRender(); });
  next.addEventListener('click', () => {
    if (qi < qsteps.length - 1) { qi++; qRender(); return; }
    showResult();
  });
  $('[data-restart]', qf).addEventListener('click', () => {
    qf.reset(); qi = 0; result.classList.remove('is-on'); stepsNav.hidden = false; qRender();
  });

  const MOD = {
    appel: ['Appel malade', 'boutons sans fil, redondance, appel localisé'],
    alarmes: ['Gestion des alarmes', 'filtrage, escalade, bon destinataire'],
    fugue: ['Anti-fugue', 'zones de vie, portes intelligentes, bracelet clé de chambre'],
    loc: ['Localisation temps réel', 'matériel et personnes sur le plan'],
    aggr: ['Alerte agression', 'alerte discrète et localisée'],
    light: ['Éclairage intelligent', 'guidage, état des chambres, ambiance']
  };
  const SUGGEST = {
    ehpad: ['appel', 'alarmes', 'fugue', 'light'],
    hopital: ['appel', 'alarmes', 'loc'],
    medico: ['appel', 'aggr', 'fugue', 'light'],
    industrie: ['loc', 'aggr', 'alarmes']
  };
  const TYPE = { ehpad: 'EHPAD / résidence', hopital: 'Hôpital / clinique', medico: 'Établissement médico-social', industrie: 'Site industriel / sensible' };
  const PROJ = {
    renov: 'Nous recommandons une migration unité par unité, en conservant les composants existants pendant la transition : aucune rupture de service.',
    neuf: 'Dans un bâtiment neuf, l\'idéal est d\'intégrer LynX® dès la conception, avec le réseau Wi-Fi/LAN et l\'éclairage.',
    ext: 'Démarrez LynX® sur la nouvelle unité, puis étendez-le progressivement au reste de l\'établissement.',
    explo: 'Une démonstration de 45 minutes vous permettra de visualiser le parcours d\'une alarme dans votre contexte.'
  };
  let quizSummary = '';

  function showResult() {
    const fd = new FormData(qf);
    const type = fd.get('type'), proj = fd.get('proj'), size = fd.get('size');
    const needs = fd.getAll('need');
    const extra = (SUGGEST[type] || []).filter(m => !needs.includes(m));
    const ul = $('.rlist', result);
    ul.innerHTML = '';
    const add = (k, label) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="rk ${label === 'Priorité' ? '' : 'opt2'}">${label}</span><span><b>${MOD[k][0]}</b> : ${MOD[k][1]}</span>`;
      ul.appendChild(li);
    };
    needs.forEach(k => add(k, 'Priorité'));
    extra.forEach(k => add(k, 'À étudier'));
    $('.result__title', result).textContent = `${TYPE[type]} · ${size}`;
    $('.result__approach', result).textContent = PROJ[proj];
    qsteps.forEach(s => s.classList.remove('is-on'));
    stepsNav.hidden = true;
    prog.style.width = '100%';
    result.classList.add('is-on');
    quizSummary = `Diagnostic express : ${TYPE[type]} (${size}). Priorités : ${needs.map(k => MOD[k][0]).join(', ') || 'à définir'}. ${PROJ[proj]}`;
  }
  $('[data-tocontact]', qf).addEventListener('click', () => {
    const m = $('#f-msg');
    if (quizSummary && !m.value.includes('Diagnostic express')) m.value = quizSummary + (m.value ? '\n\n' + m.value : '');
  });
  qRender();

  /* ---------- Formulaire de contact ---------- */
  const cf = $('#contactForm');
  cf.addEventListener('submit', e => {
    e.preventDefault();
    const bad = $$('[required]', cf).find(x => x.type === 'checkbox' ? !x.checked : !x.value.trim() || (x.type === 'email' && !x.checkValidity()));
    if (bad) { bad.focus(); bad.reportValidity && bad.reportValidity(); return; }
    const fd = new FormData(cf);
    const body = [...fd.entries()].map(([k, v]) => `${k} : ${v}`).join('\n');
    if (CONTACT_EMAIL) {
      location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Demande de démo LynX® · ' + fd.get('etablissement'))}&body=${encodeURIComponent(body)}`;
    } else {
      $('.form__okmsg', cf).textContent = 'Mode démonstration : le formulaire n\'est pas encore relié à une boîte de réception.';
    }
    $('.form__fields', cf).hidden = true;
    $('.form__ok', cf).classList.add('is-on');
  });

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
