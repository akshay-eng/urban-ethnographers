/* Urban Ethnographers: website assistant. A button at the lower right opens a chat that answers from the
   site's own content (the ue-analytics Worker, /chat). Answers stream in as they are written. The
   conversation lives in sessionStorage; questions and answers are logged for the admin page. */
(() => {
  if (window.__ueChat || window.top !== window) return;
  window.__ueChat = true;
  const END = 'https://concepts.pulplabs.ai/ue-analytics/chat';
  const KEY = 'ue_chat';
  const HELLO = 'Hello. I can answer questions about Urban Ethnographers: our research and consulting services, the sectors we work in, the TRACE process, our team, and how to get a quote.';
  const SUGGEST = ['What services do you offer?', 'Which sectors do you work in?', 'What is the TRACE process?', 'How do I get a quote?'];

  const css = `
  .uec, .uec * { box-sizing: border-box; font-family: Poppins, system-ui, -apple-system, "Segoe UI", sans-serif; }
  .uec-btn { position: fixed; right: 22px; bottom: 22px; z-index: 2147483000; display: inline-flex; align-items: center; gap: 10px; height: 54px; padding: 0 20px 0 14px; border: 0; border-radius: 999px; background: #012f43; color: #fff; font-size: 15px; font-weight: 500; cursor: pointer; box-shadow: 0 14px 34px -12px rgb(1 34 47 / .65); transition: transform .25s cubic-bezier(.2,.7,.2,1), background-color .2s; }
  .uec-btn:hover { transform: translateY(-2px); background: #0d3d53; }
  .uec-btn i { width: 32px; height: 32px; border-radius: 50%; background: #ffce04; color: #012f43; display: grid; place-items: center; }
  .uec-btn svg { width: 17px; height: 17px; }
  .uec-btn[aria-expanded="true"] { opacity: 0; pointer-events: none; transform: translateY(8px); }
  .uec-panel { position: fixed; right: 22px; bottom: 22px; z-index: 2147483001; width: min(400px, calc(100vw - 32px)); height: min(620px, calc(100svh - 44px)); background: #fff; border-radius: 16px; box-shadow: 0 30px 70px -20px rgb(1 34 47 / .5), 0 0 0 1px rgb(1 47 67 / .08); display: flex; flex-direction: column; overflow: hidden; opacity: 0; visibility: hidden; transform: translateY(14px) scale(.98); transform-origin: bottom right; transition: opacity .25s, transform .3s cubic-bezier(.2,.7,.2,1), visibility 0s .3s; color: #17232c; }
  .uec-panel.on { opacity: 1; visibility: visible; transform: none; transition: opacity .25s, transform .3s cubic-bezier(.2,.7,.2,1); }
  .uec-head { background: #012f43; color: #fff; padding: 16px 16px 16px 20px; display: flex; align-items: center; gap: 12px; flex: none; }
  .uec-head .dot { width: 36px; height: 36px; border-radius: 50%; background: #ffce04; color: #012f43; display: grid; place-items: center; flex: none; font-weight: 600; font-size: 14px; }
  .uec-head b { display: block; font-weight: 600; font-size: 15px; line-height: 1.3; }
  .uec-head small { display: block; color: rgb(255 255 255 / .7); font-size: 12.5px; line-height: 1.3; }
  .uec-head button { margin-left: auto; width: 36px; height: 36px; border-radius: 50%; border: 0; background: rgb(255 255 255 / .1); color: #fff; cursor: pointer; display: grid; place-items: center; }
  .uec-head button:hover { background: rgb(255 255 255 / .2); }
  .uec-log { flex: 1; overflow-y: auto; padding: 18px 16px 8px; display: flex; flex-direction: column; gap: 10px; background: #f7f7f4; overscroll-behavior: contain; }
  .uec-msg { max-width: 88%; padding: 11px 14px; border-radius: 14px; font-size: 14.5px; line-height: 1.55; word-wrap: break-word; }
  .uec-msg.bot { align-self: flex-start; background: #fff; border: 1px solid #e3e7ea; border-bottom-left-radius: 4px; }
  .uec-msg.me { align-self: flex-end; background: #012f43; color: #fff; border-bottom-right-radius: 4px; }
  .uec-msg a { color: #2b727b; font-weight: 500; text-decoration: underline; text-underline-offset: 3px; }
  .uec-msg ul { margin: 6px 0; padding-left: 18px; } .uec-msg li { margin: 2px 0; }
  .uec-msg p { margin: 0; } .uec-msg p + p, .uec-msg p + ul, .uec-msg ul + p { margin-top: 8px; }
  .uec-typing { display: inline-flex; gap: 4px; padding: 4px 0; } .uec-typing i { width: 7px; height: 7px; border-radius: 50%; background: #7ebec5; animation: uecb 1s infinite ease-in-out; } .uec-typing i:nth-child(2) { animation-delay: .15s; } .uec-typing i:nth-child(3) { animation-delay: .3s; }
  @keyframes uecb { 0%, 80%, 100% { opacity: .3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
  .uec-chips { display: flex; flex-wrap: wrap; gap: 8px; padding: 4px 0 6px; }
  .uec-chips button { border: 1px solid #cfd6db; background: #fff; color: #012f43; border-radius: 999px; padding: 8px 12px; font-size: 13px; font-weight: 500; cursor: pointer; transition: background-color .2s, border-color .2s; text-align: left; }
  .uec-chips button:hover { background: #fff4c2; border-color: #ffce04; }
  .uec-form { display: flex; gap: 8px; padding: 12px; border-top: 1px solid #e3e7ea; background: #fff; flex: none; align-items: flex-end; }
  .uec-form textarea { flex: 1; resize: none; border: 1px solid #cfd6db; border-radius: 10px; padding: 11px 12px; font-size: 15px; line-height: 1.4; max-height: 120px; min-height: 44px; color: #17232c; outline: none; }
  .uec-form textarea:focus { border-color: #012f43; box-shadow: 0 0 0 3px rgb(1 47 67 / .12); }
  .uec-form button { width: 44px; height: 44px; border-radius: 10px; border: 0; background: #ffce04; color: #012f43; cursor: pointer; display: grid; place-items: center; flex: none; }
  .uec-form button:disabled { opacity: .5; cursor: default; }
  .uec-form button svg { width: 18px; height: 18px; }
  .uec-note { font-size: 11.5px; color: #66727c; padding: 0 14px 10px; background: #fff; flex: none; line-height: 1.4; }
  .uec-note a { color: inherit; }
  .uec :focus-visible { outline: 3px solid #ffce04; outline-offset: 2px; }
  @media (max-width: 560px) {
    .uec-btn { right: 14px; bottom: 14px; height: 52px; padding: 0 18px 0 12px; }
    .uec-panel { right: 0; bottom: 0; width: 100vw; height: 100svh; border-radius: 0; }
  }
  @media (prefers-reduced-motion: reduce) { .uec-btn, .uec-panel { transition: none; } .uec-typing i { animation: none; } }`;

  const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const BUBBLE = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 4.5h13v9h-7l-4 3v-3h-2z"/></svg>';
  const X = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inline = (s) => esc(s)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}"${u.includes(location.host) ? '' : ' target="_blank" rel="noopener"'}>${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])((?:contact|hr)@urbanethnographers\.in)/g, '$1<a href="mailto:$2">$2</a>');
  const md = (text) => {
    const out = []; let list = null;
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      const m = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (m) { if (!list) { list = []; out.push(list); } list.push(m[1]); continue; }
      list = null;
      if (line) out.push(line);
    }
    return out.map((b) => (Array.isArray(b) ? `<ul>${b.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>` : `<p>${inline(b)}</p>`)).join('');
  };

  let msgs = [];
  try { msgs = JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-30))); } catch {} };

  const root = document.createElement('div');
  root.className = 'uec';
  root.innerHTML = `<style>${css}</style>
  <button class="uec-btn" type="button" aria-expanded="false" aria-controls="uec-panel"><i>${BUBBLE}</i>Ask UE</button>
  <section class="uec-panel" id="uec-panel" role="dialog" aria-label="Ask Urban Ethnographers" aria-modal="false">
    <header class="uec-head"><span class="dot" aria-hidden="true">UE</span><div><b>Ask Urban Ethnographers</b><small>Answers from our website</small></div><button type="button" class="uec-close" aria-label="Close the chat">${X}</button></header>
    <div class="uec-log" aria-live="polite"></div>
    <form class="uec-form" aria-label="Chat with Urban Ethnographers"><label class="uec-sr" for="uec-in" style="position:absolute;left:-9999px">Your question</label><textarea id="uec-in" rows="1" placeholder="Ask about our services, sectors or team" maxlength="600"></textarea><button type="submit" aria-label="Send">${ARROW}</button></form>
    <p class="uec-note">Answers are generated from this website and may be incomplete. For a quote, write to <a href="mailto:contact@urbanethnographers.in">contact@urbanethnographers.in</a>.</p>
  </section>`;
  const mount = () => document.body.append(root);
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);

  const btn = root.querySelector('.uec-btn'), panel = root.querySelector('.uec-panel'), log = root.querySelector('.uec-log');
  const form = root.querySelector('.uec-form'), input = root.querySelector('textarea'), send = form.querySelector('button');
  let busy = false;

  const bubble = (role, html) => { const d = document.createElement('div'); d.className = `uec-msg ${role}`; d.innerHTML = html; log.append(d); log.scrollTop = log.scrollHeight; return d; };
  const render = () => {
    log.innerHTML = '';
    bubble('bot', md(HELLO));
    if (!msgs.length) {
      const c = document.createElement('div'); c.className = 'uec-chips';
      c.innerHTML = SUGGEST.map((s) => `<button type="button">${esc(s)}</button>`).join('');
      c.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ask(b.textContent); });
      log.append(c);
    }
    msgs.forEach((m) => bubble(m.role === 'user' ? 'me' : 'bot', m.role === 'user' ? `<p>${esc(m.content)}</p>` : md(m.content)));
  };
  const open = (on) => {
    panel.classList.toggle('on', on); btn.setAttribute('aria-expanded', on);
    if (on) { render(); setTimeout(() => input.focus(), 120); } else btn.focus();
  };
  btn.addEventListener('click', () => open(true));
  root.querySelector('.uec-close').addEventListener('click', () => open(false));
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
  input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = `${Math.min(120, input.scrollHeight)}px`; });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });

  const ids = () => {
    let vid = '', sid = '';
    try { vid = localStorage.getItem('ue_vid') || ''; sid = JSON.parse(sessionStorage.getItem('ue_sess') || '{}').id || ''; } catch {}
    // no tracker session (Do Not Track, opted out): a random id for this tab, so the per-session limit is per visitor
    if (!sid) { try { sid = sessionStorage.getItem('ue_chat_sid') || ''; } catch {} if (!sid) { sid = 'c' + Math.random().toString(36).slice(2, 12); try { sessionStorage.setItem('ue_chat_sid', sid); } catch {} } }
    return { vid, sid };
  };

  async function ask(text) {
    const q = String(text || '').trim();
    if (!q || busy) return;
    busy = true; send.disabled = true; input.value = ''; input.style.height = '';
    root.querySelector('.uec-chips')?.remove();
    msgs.push({ role: 'user', content: q }); save();
    bubble('me', `<p>${esc(q)}</p>`);
    const out = bubble('bot', '<span class="uec-typing" aria-label="Writing"><i></i><i></i><i></i></span>');
    let answer = '';
    try {
      const r = await fetch(END, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ ...ids(), path: location.pathname, messages: msgs.slice(-8) }) });
      if ((r.headers.get('content-type') || '').includes('event-stream') && r.body) {
        const reader = r.body.getReader(), dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split('\n'); buf = lines.pop();
          for (const line of lines) {
            const l = line.trim();
            if (!l.startsWith('data:')) continue;
            const d = l.slice(5).trim();
            if (!d || d === '[DONE]') continue;
            try { answer += JSON.parse(d).response || ''; } catch {}
          }
          if (answer) { out.innerHTML = md(answer); log.scrollTop = log.scrollHeight; }
        }
      } else {
        answer = (await r.json()).answer || '';
      }
    } catch { answer = ''; }
    answer = answer.trim() || 'Sorry, I could not answer that just now. Please try again, or write to contact@urbanethnographers.in.';
    out.innerHTML = md(answer);
    msgs.push({ role: 'assistant', content: answer }); save();
    log.scrollTop = log.scrollHeight;
    busy = false; send.disabled = false; input.focus();
  }
})();
