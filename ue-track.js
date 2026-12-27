/* Urban Ethnographers: anonymous interaction tracker.
   Records page views, the sections a visitor reaches, scroll depth, engaged time, clicks (where and on what)
   and form submits (never what was typed). A random visitor id lives in localStorage; no cookies, no names.
   Skipped for Do Not Track, inside iframes (the admin heatmap), on /admin/ and for browsers that opted out
   (localStorage ue_optout = 1, set by the admin page). Sends to the ue-analytics Worker. */
(() => {
  if (window.__ueTrack) return;
  window.__ueTrack = true;
  const END = 'https://concepts.pulplabs.ai/ue-analytics/collect';
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  if (navigator.doNotTrack === '1' || window.top !== window || /\/admin\/?/.test(location.pathname) || ls('ue_optout') === '1') return;
  if (/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;

  const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  let vid = ls('ue_vid');
  if (!vid) { vid = rid(); ls('ue_vid', vid); }
  let sess = {};
  try { sess = JSON.parse(sessionStorage.getItem('ue_sess') || '{}'); } catch {}
  if (!sess.id || Date.now() - (sess.t || 0) > 30 * 60e3) sess = { id: rid(), t: Date.now(), first: true };
  const touch = () => { sess.t = Date.now(); try { sessionStorage.setItem('ue_sess', JSON.stringify({ id: sess.id, t: sess.t })); } catch {} };
  touch();

  let queue = [], pv = null, path = '', visible = 0, visFrom = 0, maxScroll = 0, seen = new Set(), io = null;
  const page = () => location.pathname;
  const scrollPct = () => { const h = document.documentElement.scrollHeight - innerHeight; return h <= 0 ? 100 : Math.min(100, Math.round((scrollY / h) * 100)); };
  const engaged = () => visible + (visFrom ? Date.now() - visFrom : 0);

  const flush = (beacon) => {
    if (!queue.length) return;
    const body = JSON.stringify({ vid, sid: sess.id, vw: innerWidth, vh: innerHeight, events: queue.splice(0, 60) });
    if (beacon && navigator.sendBeacon && navigator.sendBeacon(END, new Blob([body], { type: 'text/plain' }))) return;
    fetch(END, { method: 'POST', body, keepalive: true, headers: { 'content-type': 'text/plain' } }).catch(() => {});
  };
  const push = (type, data) => {
    queue.push({ t: Date.now(), type, path, pv, data: data || {} });
    touch();
    if (queue.length >= 25) flush();
  };

  // sections: the page's top-level blocks, named by their heading
  const nameOf = (el, i) => {
    const h = el.querySelector('h1, h2, h3');
    const t = (el.getAttribute('aria-label') || (h && (h.innerText || h.textContent)) || el.id || el.className || '').replace(/\s+/g, ' ').trim();
    return (t || `Block ${i + 1}`).slice(0, 70);
  };
  const watchSections = () => {
    io && io.disconnect();
    const els = [...document.querySelectorAll('main > section, main > div, main > header, main section[id], footer')]
      .filter((el, i, a) => el.offsetHeight > 120 && !a.some((o) => o !== el && o.contains(el)));
    io = new IntersectionObserver((entries) => entries.forEach((e) => {
      const el = e.target;
      if (!e.isIntersecting || seen.has(el)) return;
      if (e.intersectionRatio >= 0.4 || e.intersectionRect.height >= innerHeight * 0.45) {
        seen.add(el);
        push('section', { section: nameOf(el, els.indexOf(el)), i: els.indexOf(el) });
      }
    }), { threshold: [0, 0.2, 0.4, 0.6] });
    els.forEach((el) => io.observe(el));
  };

  const leave = (type) => { if (pv) push(type, { dur: engaged(), scroll: Math.max(maxScroll, scrollPct()) }); };
  const pageview = (routed) => {
    path = page(); pv = rid(); visible = 0; visFrom = document.visibilityState === 'visible' ? Date.now() : 0; maxScroll = scrollPct(); seen = new Set();
    let ref = '';
    if (sess.first && document.referrer) { try { const r = new URL(document.referrer); if (r.host !== location.host) ref = r.host.replace(/^www\./, ''); } catch {} }
    const u = new URLSearchParams(location.search).get('utm_source');
    sess.first = false;
    push('pageview', { title: document.title, ref: u ? `utm:${u}` : ref });
    // after an in-site route change the old page stays on screen through the transition: wait for the new one
    io && io.disconnect();
    const first = routed ? 1300 : 400;
    setTimeout(() => { if (path === page()) watchSections(); }, first); setTimeout(() => { if (path === page()) watchSections(); }, first + 1600);
    flush();
  };

  addEventListener('scroll', () => { maxScroll = Math.max(maxScroll, scrollPct()); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (visFrom) { visible += Date.now() - visFrom; visFrom = 0; } leave('ping'); flush(true); }
    else visFrom = Date.now();
  });
  addEventListener('pagehide', () => { leave('leave'); flush(true); });
  setInterval(() => { if (document.visibilityState === 'visible' && pv) leave('ping'); flush(); }, 20000);
  setInterval(() => flush(), 5000);

  // clicks: what was clicked, in which section, and where on the page (x as % of the width, y in page pixels)
  document.addEventListener('click', (ev) => {
    const t = ev.target instanceof Element ? ev.target : null;
    if (!t) return;
    const el = t.closest('a, button, [role="tab"], [role="button"], summary, label, input, select, textarea, [data-track]');
    const sec = t.closest('main > section, main > div, section[id], footer');
    let label = '', href = '';
    if (el) {
      label = (el.getAttribute('aria-label') || el.getAttribute('data-track') || el.textContent || el.getAttribute('title') || el.getAttribute('name') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 90);
      if (el.tagName === 'A') href = el.getAttribute('href') || '';
    }
    push('click', {
      label, href, section: sec ? nameOf(sec, 0) : '',
      x: Math.round((ev.clientX / innerWidth) * 1000) / 10, y: Math.round(ev.clientY + scrollY), h: document.documentElement.scrollHeight,
    });
    if (href && /^https?:/.test(href) && !href.includes(location.host)) flush(true);
  }, true);
  document.addEventListener('submit', (ev) => {
    const f = ev.target;
    push('submit', { label: (f.getAttribute('aria-label') || f.id || 'form').slice(0, 60), section: nameOf(f.closest('section') || f, 0) });
    flush(true);
  }, true);

  // single-page navigation (the main site's router)
  const onRoute = () => { if (page() !== path) { leave('leave'); pageview(true); } };
  for (const m of ['pushState', 'replaceState']) {
    const orig = history[m];
    history[m] = function (...a) { const r = orig.apply(this, a); setTimeout(onRoute, 0); return r; };
  }
  addEventListener('popstate', () => setTimeout(onRoute, 0));

  pageview();
})();
