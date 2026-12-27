// Urban Ethnographers templates: shared behaviour. Small, no dependencies.
document.documentElement.classList.remove('no-js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// header: a shadow once the page scrolls; the phone menu
const hdr = document.querySelector('.hdr');
if (hdr) {
  const onScroll = () => hdr.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const btn = hdr.querySelector('.hdr__menu');
  btn?.addEventListener('click', () => { const open = hdr.classList.toggle('is-open'); btn.setAttribute('aria-expanded', open); });
  hdr.querySelectorAll('.hdr__sheet a').forEach(a => a.addEventListener('click', () => { hdr.classList.remove('is-open'); btn?.setAttribute('aria-expanded', 'false'); }));
}

// reveal once as it enters
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('[data-r]').forEach(el => io.observe(el));

// slider: [data-slider] holds [data-slide] items, [data-prev] / [data-next] buttons and [data-dots]
document.querySelectorAll('[data-slider]').forEach(root => {
  const slides = [...root.querySelectorAll('[data-slide]')];
  const dots = root.querySelector('[data-dots]');
  let i = 0, timer;
  const dotEls = slides.map((_, k) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Show quote ${k + 1}`); b.addEventListener('click', () => go(k, true)); dots?.append(b); return b; });
  const go = (n, user) => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.setAttribute('aria-hidden', k !== i); });
    dotEls.forEach((d, k) => d.classList.toggle('is-on', k === i));
    if (user) restart();
  };
  const restart = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => go(i + 1), 7000); };
  root.querySelector('[data-prev]')?.addEventListener('click', () => go(i - 1, true));
  root.querySelector('[data-next]')?.addEventListener('click', () => go(i + 1, true));
  root.addEventListener('pointerenter', () => clearInterval(timer));
  root.addEventListener('pointerleave', restart);
  go(0); restart();
});

// tabs: [data-tabs] with [data-tab] buttons and [data-panel] panels (same order); hover or click
document.querySelectorAll('[data-tabs]').forEach(root => {
  const tabs = [...root.querySelectorAll('[data-tab]')];
  const panels = [...root.querySelectorAll('[data-panel]')];
  const show = n => { tabs.forEach((t, k) => { t.classList.toggle('is-on', k === n); t.setAttribute('aria-selected', k === n); }); panels.forEach((p, k) => p.classList.toggle('is-on', k === n)); };
  tabs.forEach((t, k) => { t.addEventListener('click', () => show(k)); if (root.dataset.tabs === 'hover') t.addEventListener('pointerenter', e => e.pointerType === 'mouse' && show(k)); });
  show(0);
});

// strips: [data-strips] whose children [data-strip] open one at a time
document.querySelectorAll('[data-strips]').forEach(root => {
  const items = [...root.querySelectorAll('[data-strip]')];
  const open = n => items.forEach((s, k) => { s.classList.toggle('is-open', k === n); s.querySelector('button')?.setAttribute('aria-expanded', k === n); });
  items.forEach((s, k) => { s.querySelector('button')?.addEventListener('click', () => open(k)); s.addEventListener('pointerenter', e => e.pointerType === 'mouse' && open(k)); });
  open(0);
});

// photo cycling: [data-cycle] holds several <img> (the first .on); cycles while the pointer is on its [data-cycle-host]
document.querySelectorAll('[data-cycle]').forEach((ph) => {
  const imgs = [...ph.querySelectorAll('img')];
  if (imgs.length < 2) return;
  const dots = ph.querySelector('.dots');
  if (dots) dots.innerHTML = imgs.map((_, k) => `<i${k ? '' : ' class="on"'}></i>`).join('');
  let i = 0, t;
  const show = (n) => { i = n % imgs.length; imgs.forEach((im, k) => im.classList.toggle('on', k === i)); dots && [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i)); };
  const host = ph.closest('[data-cycle-host]') || ph;
  host.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse' || reduce) return; clearInterval(t); show(i + 1); t = setInterval(() => show(i + 1), 1500); });
  host.addEventListener('pointerleave', () => clearInterval(t));
});

// scrollers: [data-scroller] with a [data-view], [data-sprev] / [data-snext] buttons, an optional [data-prog] and data-auto (ms)
document.querySelectorAll('[data-scroller]').forEach((root) => {
  const view = root.querySelector('[data-view]');
  if (!view) return;
  const prog = root.querySelector('[data-prog]');
  const step = () => { const c = view.querySelector('li'); return c ? c.getBoundingClientRect().width + 20 : view.clientWidth * 0.8; };
  const upd = () => { const max = view.scrollWidth - view.clientWidth; prog && prog.style.setProperty('--p', `${Math.max(10, max > 0 ? (view.scrollLeft / max) * 100 : 100)}%`); };
  view.addEventListener('scroll', upd, { passive: true }); upd();
  const go = (d) => {
    const max = view.scrollWidth - view.clientWidth - 2;
    if (d > 0 && view.scrollLeft >= max) view.scrollTo({ left: 0, behavior: 'smooth' });
    else if (d < 0 && view.scrollLeft <= 2) view.scrollTo({ left: max, behavior: 'smooth' });
    else view.scrollBy({ left: d * step(), behavior: 'smooth' });
  };
  root.querySelector('[data-sprev]')?.addEventListener('click', () => go(-1));
  root.querySelector('[data-snext]')?.addEventListener('click', () => go(1));
  const auto = +root.dataset.auto || 0; let t;
  const run = () => { clearInterval(t); if (auto && !reduce) t = setInterval(() => { if (document.visibilityState === 'visible') go(1); }, auto); };
  root.addEventListener('pointerenter', () => clearInterval(t)); root.addEventListener('pointerleave', run); run();
});
