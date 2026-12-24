'use strict';
{
/* ---------- À régler par l'entreprise ----------
   ENDPOINT : adresse d'un service de formulaire (Formspree, Web3Forms, script maison…).
   Vide : le visiteur envoie lui-même la demande par e-mail ou SMS prérempli. */
const ENDPOINT = '';
const EMAIL = 'hugueninmaconnerieterrassement@outlook.fr';
const MOBILE = '+33646537143';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.add('js');

/* ---------- Film du chantier, piloté par le défilement ---------- */
const film = $('.film'), pics = $$('.pics img'), caps = $$('.cap'), steps = $$('.steps button'), N = pics.length;
const cv = $('.pics canvas'), ctx = cv.getContext('2d'), F = 48, seq = [];
let cur = 0, tick = 0, ready = false, last = -1;
const draw = () => {
  tick = 0;
  const run = film.offsetHeight - innerHeight, p = Math.min(1, Math.max(0, (scrollY - film.offsetTop + 72) / run)) * N;
  // Chaque étape reste nette, puis fond vers la suivante sur la fin de son segment.
  // Entre les étapes 1 et 2, la mini-pelle creuse image par image si la séquence est chargée.
  pics.forEach((im, i) => { if (i) { const [a, d] = i === 1 && ready ? [1.42, .1] : [i - .35, .35], o = Math.min(1, Math.max(0, (p - a) / d)); im.style.opacity = calm.matches ? Math.round(o) : o; } });
  if (ready) {
    const f = Math.round(Math.min(1, Math.max(0, (p - .08) / 1.32)) * (F - 1));
    if (f !== last) { ctx.drawImage(seq[f], 0, 0, cv.width, cv.height); last = f; }
    cv.style.opacity = Math.min(1, Math.max(0, p / .06));
  }
  const n = Math.min(N - 1, Math.floor(p + .2));
  steps.forEach((b, i) => b.style.setProperty('--p', Math.min(1, Math.max(0, p - i))));
  if (n !== cur) { cur = n; caps.forEach((c, i) => c.classList.toggle('on', i === n)); steps.forEach((b, i) => i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); }
};
const ask = () => { tick = tick || requestAnimationFrame(draw); };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); draw();
const load = async () => {
  if (calm.matches || navigator.connection?.saveData) return;
  try { await Promise.all(Array.from({ length: F }, async (_, i) => { const im = new Image(); im.src = `assets/film/pelle/${String(i).padStart(2, '0')}.webp`; await im.decode(); seq[i] = im; })); ready = true; ask(); } catch { /* repli : fondu entre les images */ }
};
document.readyState === 'complete' ? load() : addEventListener('load', load);
steps.forEach((b, i) => b.addEventListener('click', () => scrollTo({ top: film.offsetTop - 72 + (film.offsetHeight - innerHeight) * (i ? i + .3 : 0) / N })));

const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .2 });
$$('.serv figure,.big').forEach(e => seen.observe(e));

/* ---------- Galerie ---------- */
const shots = $$('.gal button'), box = $('#box');
let at = 0;
const live = () => shots.filter(b => !b.hidden);
const show = i => { const l = live(); at = (i + l.length) % l.length; $('img', box).src = l[at].dataset.full; $('img', box).alt = $('p', box).textContent = $('span', l[at]).textContent; };
$$('.filt button').forEach(f => f.addEventListener('click', () => {
  $$('.filt button').forEach(b => b.setAttribute('aria-pressed', b === f));
  shots.forEach(b => { b.hidden = !!f.dataset.f && b.dataset.c !== f.dataset.f; });
}));
shots.forEach(b => b.addEventListener('click', () => { show(live().indexOf(b)); box.showModal(); }));
$('#bp').onclick = () => show(at - 1); $('#bn').onclick = () => show(at + 1); $('#bx').onclick = () => box.close();
box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });

/* ---------- Rendez-vous ---------- */
const form = $('#rdv'), sets = $$('fieldset', form), err = $('.err', form), days = $('#jours');
let step = 0, day = null, page = 0;
const fmt = (d, o) => d.toLocaleDateString('fr-FR', o);
const long = d => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const ferie = d => {
  if (['1-1', '1-5', '8-5', '14-7', '15-8', '1-11', '11-11', '25-12'].includes(d.getDate() + '-' + (d.getMonth() + 1))) return true;
  const y = d.getFullYear(), a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, q = h + l - 7 * m + 114;
  return [1, 39, 50].some(n => new Date(y, (q / 31 | 0) - 1, q % 31 + 1 + n).toDateString() === d.toDateString());
};
const cal = () => {
  const t = new Date(), min = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 2);
  const mon = new Date(min.getFullYear(), min.getMonth(), min.getDate() - (min.getDay() + 6) % 7 + (min.getDay() % 6 ? 0 : 7) + page * 14);
  const list = [0, 1, 2, 3, 4, 7, 8, 9, 10, 11].map(n => new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + n));
  const a = fmt(list[0], { month: 'short' }), z = fmt(list[9], { month: 'short', year: 'numeric' });
  $('#mois').textContent = z.startsWith(a) ? z : a + ' – ' + z;
  days.replaceChildren(...list.map(d => {
    const b = document.createElement('button'), n = document.createElement('b');
    b.type = 'button'; n.textContent = d.getDate(); b.append(fmt(d, { weekday: 'short' }), n);
    b.setAttribute('aria-label', long(d)); b.disabled = d < min || ferie(d);
    b.setAttribute('aria-pressed', !!day && +d === +day);
    b.onclick = () => { day = d; $$('button', days).forEach(x => x.setAttribute('aria-pressed', x === b)); err.textContent = ''; };
    return b;
  }));
  $('#prev').disabled = !page; $('#next').disabled = page > 4;
};
$('#prev').onclick = () => { page--; cal(); }; $('#next').onclick = () => { page++; cal(); }; cal();

const go = (n, focus = true) => {
  step = n; err.textContent = '';
  sets.forEach((f, i) => { f.hidden = i !== n; });
  $$('.prog li').forEach((l, i) => l.classList.toggle('on', i <= n));
  $('.done').hidden = n < 3; $('.ctl').hidden = n > 2; $('#back').hidden = !n;
  $('#go').textContent = n === 2 ? 'Préparer ma demande' : 'Continuer';
  if (ENDPOINT && n === 2) $('#go').textContent = 'Envoyer ma demande';
  if (focus) { (n < 3 ? $('legend', sets[n]) : $('.done h3')).focus({ preventScroll: true }); if (form.getBoundingClientRect().top < 0) form.scrollIntoView(); }
};
const check = () => {
  const d = new FormData(form);
  if (step === 0) return d.get('type') ? '' : 'Choisissez un type de projet.';
  if (step === 1) return !day ? 'Choisissez un jour.' : !d.get('slot') ? 'Choisissez le matin ou l’après-midi.' : '';
  const bad = ['nom', 'tel', 'ville', 'mail'].filter(k => { const e = $('#' + k), v = e.value.trim(), ko = k === 'tel' ? v.replace(/\D/g, '').length < 10 : k === 'mail' ? !e.validity.valid : !v; e.setAttribute('aria-invalid', ko); return ko; });
  if (!bad.length) return '';
  $('#' + bad[0]).focus();
  return { nom: 'Indiquez votre nom.', tel: 'Indiquez un numéro à 10 chiffres.', ville: 'Indiquez la commune du chantier.', mail: 'Vérifiez l’adresse e-mail.' }[bad[0]];
};
const text = () => {
  const d = new FormData(form), g = k => (d.get(k) || '').trim();
  return ['Bonjour,', '', 'Je souhaite un rendez-vous ' + long(day) + ', ' + g('slot') + '.', '', 'Projet : ' + g('type'), g('desc') && 'Détails : ' + g('desc'), 'Commune : ' + g('ville'), 'Nom : ' + g('nom'), 'Téléphone : ' + g('tel'), g('mail') && 'E-mail : ' + g('mail')].filter((x, i) => x || i < 5).join('\n');
};
form.addEventListener('submit', async e => {
  e.preventDefault();
  const m = check(); err.textContent = m; if (m) return;
  if (step < 2) return go(step + 1);
  const t = text(), sub = 'Demande de rendez-vous : ' + new FormData(form).get('type');
  $('#recap').textContent = t;
  $('#bymail').href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(sub) + '&body=' + encodeURIComponent(t.replace(/\n/g, '\r\n'));
  $('#bysms').href = 'sms:' + MOBILE + '?&body=' + encodeURIComponent(t);
  let sent = false;
  if (ENDPOINT) {
    $('#go').disabled = true;
    try { const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ subject: sub, message: t }) }); sent = r.ok; } catch { /* repli : e-mail ou SMS */ }
    $('#go').disabled = false;
  }
  if (sent) { $('.done h3').textContent = 'Demande envoyée'; $('#info').textContent = 'Merci. Nous vous rappelons pour confirmer le créneau.'; $('.done .acts').hidden = $('#edit').hidden = true; }
  go(3);
});
form.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
form.addEventListener('change', () => { err.textContent = ''; });
$('#back').onclick = () => go(step - 1); $('#edit').onclick = () => go(0);
$('#copy').onclick = async e => { try { await navigator.clipboard.writeText($('#recap').textContent); e.target.textContent = 'Texte copié'; } catch { getSelection().selectAllChildren($('#recap')); } };
$$('[data-type]').forEach(a => a.addEventListener('click', () => { const r = $$('[name=type]').find(x => x.value === a.dataset.type); if (r) { r.checked = true; if (step > 2) go(0, false); } }));
}
