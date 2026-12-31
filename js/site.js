// Public site: background video, scroll effects, project filters, photo viewer. Every page is complete without this file.
(() => {
  window.siteReady = true;
  const $ = (s, r = document) => [...r.querySelectorAll(s)], fx = document.documentElement.classList.contains('fx');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // background video: fetched after the page itself, and left out on slow or metered connections
  const v = document.querySelector('.hero-v'), b = document.querySelector('.vbtn'), net = navigator.connection || {};
  if (v && !calm && !net.saveData && !/2g|3g/.test(net.effectiveType || '')) {
    let stopped = false, seen = true;
    const play = () => v.play().catch(() => {}), start = () => { v.muted = true; v.src = v.dataset.src; play(); };
    v.addEventListener('playing', () => { v.classList.add('on'); b.hidden = false; }, { once: true });
    b.onclick = () => { stopped = !stopped; stopped ? v.pause() : play(); b.classList.toggle('off', stopped); b.setAttribute('aria-label', stopped ? b.dataset.play : b.dataset.pause); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!v.src || stopped) return; seen ? play() : v.pause(); }).observe(v);
    document.readyState === 'complete' ? start() : addEventListener('load', start);
  }

  // menu bar gets lower once the page is scrolled (two thresholds, so it never flickers at the edge)
  const nav = document.querySelector('.nav'); let small = false;
  const bar = () => { const n = small ? scrollY > 40 : scrollY > 120; if (n !== small) nav.classList.toggle('small', small = n); };
  addEventListener('scroll', bar, { passive: true }); bar();

  if (fx) {
    const mark = (sel, cls) => $(sel).forEach(e => { e.classList.add(cls); const i = [...e.parentNode.children].indexOf(e); e.style.setProperty('--d', Math.min(i, 5) * .08 + 's'); });
    mark('.sec-head,.svc,.proj,.quote,.vm>.card,.split>div:first-child,.member,.svc-row>div:not(.media),.proj-meta,.gallery a,.contact-list li,.form', 'rv');
    mark('.svc-row .media', 'rv-img');
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add('in');
      setTimeout(() => { e.target.classList.remove('rv', 'rv-img', 'in'); e.target.style.removeProperty('--d'); }, 1700); }), { rootMargin: '0px 0px -8% 0px' });
    $('.rv,.rv-img').forEach(e => io.observe(e));

    // figures count up to their value; "50+" keeps its sign
    const co = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; co.unobserve(e.target);
      const el = e.target, text = el.textContent, m = /\d+/.exec(text); if (!m || +m[0] < 2) return;
      const t0 = performance.now(), end = +m[0]; el.style.minWidth = el.offsetWidth + 'px';
      const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / 1400)); el.textContent = k < 1 ? text.replace(m[0], Math.round(end * (1 - (1 - k) ** 3))) : text; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step); }));
    $('[data-count]').forEach(e => co.observe(e));
  }

  $('[data-filter]').forEach(b => b.onclick = () => {
    $('[data-filter]').forEach(x => x.classList.toggle('on', x === b));
    $('[data-cat]').forEach(c => c.style.display = b.dataset.filter === '*' || c.dataset.cat === b.dataset.filter ? '' : 'none');
  });

  // the photo of a project travels from its card to the top of the project page (browsers with page transitions)
  $('.proj-link').forEach(a => a.addEventListener('click', () => { $('.shot,.ph-img').forEach(x => x.style.viewTransitionName = ''); a.querySelector('.shot').style.viewTransitionName = 'shot'; }));
  addEventListener('pageshow', e => { if (e.persisted) setTimeout(() => $('.shot').forEach(x => x.style.viewTransitionName = ''), 900); });

  // gallery and photo viewer: arrows, keyboard, swipe, thumbnails
  const pics = $('.gallery a'), ease = 'cubic-bezier(.2,.75,.2,1)', move = (el, k, o) => calm || !el.animate ? { finished: Promise.resolve() } : el.animate(k, { duration: 380, easing: ease, fill: 'both', ...o });
  pics.forEach((a, n) => {
    const im = a.querySelector('img'), fit = () => im.naturalWidth && a.style.setProperty('--ar', (im.naturalWidth / im.naturalHeight).toFixed(3));
    im.complete ? fit() : im.addEventListener('load', fit);
    a.onclick = e => { e.preventDefault(); view(n); };
  });
  const el = (tag, cls, on) => { const x = document.createElement(tag); if (cls) x.className = cls; if (tag === 'button') { x.type = 'button'; x.onclick = on; } return x; };
  function view(i) {
    const d = el('dialog', 'lb'), top = el('div', 'lb-top'), num = el('span'), x = el('button', '', () => close()), stage = el('div', 'lb-stage'), cap = el('p', 'lb-cap'), th = el('div', 'lb-th'), foot = el('div');
    x.textContent = '×'; x.setAttribute('aria-label', pics[0].parentNode.dataset.close); num.dir = 'ltr'; num.setAttribute('aria-live', 'polite'); stage.dir = th.dir = 'ltr';
    const pic = k => { const im = new Image(); im.src = pics[k].href; im.alt = pics[k].querySelector('img').alt; im.draggable = false; return im; };
    let cur = pic(i), closing = false; stage.append(cur);
    const thumbs = pics.map((p, k) => { const t = el('button', '', () => go(k, k > i ? 1 : -1)); t.style.backgroundImage = `url("${p.href}")`; t.setAttribute('aria-label', `${k + 1} / ${pics.length}`); return t; });
    const paint = () => { num.textContent = `${i + 1} / ${pics.length}`; cap.textContent = cur.alt; thumbs.forEach((t, k) => t.classList.toggle('on', k === i));
      const t = thumbs[i]; th.scrollTo({ left: t.offsetLeft - th.clientWidth / 2 + t.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); for (const s of [1, -1]) new Image().src = pics[(i + s + pics.length) % pics.length].href; };
    const go = (k, dir, from = 0) => { k = (k + pics.length) % pics.length; if (k === i) return; const old = cur; i = k; cur = pic(i); stage.append(cur);
      move(old, [{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: `translateX(${-dir * 40}%)`, opacity: 0 }]).finished.then(() => old.remove(), () => old.remove());
      move(cur, [{ transform: `translateX(${dir * 40}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }]); paint(); };
    // opens from, and closes back to, the photo that was clicked
    const thumbAt = () => { const a = pics[i].getBoundingClientRect(), s = stage.getBoundingClientRect(), r = (cur.naturalWidth / cur.naturalHeight) || a.width / a.height, pad = parseFloat(getComputedStyle(cur).paddingLeft) * 2, w = Math.min(s.width - pad, s.height * r); return `translate(${a.left + a.width / 2 - s.left - s.width / 2}px,${a.top + a.height / 2 - s.top - s.height / 2}px) scale(${a.width / w})`; };
    const close = () => { if (closing) return; closing = true; const a = pics[i], r = a.getBoundingClientRect(), near = r.bottom > 0 && r.top < innerHeight; stage.style.overflow = 'visible';
      move(d, [{ backgroundColor: 'rgba(8,14,24,.96)' }, { backgroundColor: 'rgba(8,14,24,0)' }], { duration: 300 }); [top, foot, ...$('.go', d)].forEach(e => move(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 150 }));
      const end = () => d.close(); move(cur, near ? [{ transform: 'none' }, { transform: thumbAt() }] : [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).finished.then(end, end); };
    top.append(num, x); foot.append(cap); if (pics.length > 1) { th.append(...thumbs); foot.append(th); for (const [s, c, t] of [[-1, 'l', '‹'], [1, 'r', '›']]) { const g = el('button', 'go ' + c, ev => { ev.stopPropagation(); go(i + s, s); }); g.textContent = t; g.setAttribute('aria-label', s < 0 ? '←' : '→'); stage.append(g); } }
    d.append(top, stage, foot);
    let x0 = null, dx = 0;
    stage.onpointerdown = e => { if (e.isPrimary && !e.target.closest('button')) { x0 = e.clientX; dx = 0; } };
    stage.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; if (pics.length > 1 && Math.abs(dx) > 6) { cur.getAnimations().forEach(a => a.cancel()); cur.style.transform = `translateX(${dx}px)`; } };
    const up = e => { if (x0 === null) return; x0 = null; cur.style.transform = ''; if (e.type === 'pointercancel') return; if (Math.abs(dx) > 60 && pics.length > 1) go(i - Math.sign(dx), -Math.sign(dx), dx); else if (Math.abs(dx) < 6) close(); else move(cur, [{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 200 }); };
    stage.onpointerup = stage.onpointercancel = stage.onpointerleave = up;
    d.onkeydown = e => { if (e.key === 'ArrowLeft') go(i - 1, -1); if (e.key === 'ArrowRight') go(i + 1, 1); };
    d.oncancel = e => { e.preventDefault(); close(); }; d.onclose = () => { d.remove(); document.documentElement.style.overflow = ''; pics[i].focus({ preventScroll: true }); };
    document.body.append(d); document.documentElement.style.overflow = 'hidden'; d.showModal(); x.focus(); paint();
    const show = () => { move(cur, [{ transform: thumbAt() }, { transform: 'none' }]); }; stage.style.overflow = 'visible'; show(); setTimeout(() => { if (!closing) stage.style.overflow = ''; }, 400);
    move(d, [{ backgroundColor: 'rgba(8,14,24,0)' }, { backgroundColor: 'rgba(8,14,24,.96)' }]);
  }

  // contact form
  const f = document.querySelector('form[data-cfg]');
  if (f) {
    const C = JSON.parse(f.dataset.cfg), v = n => f.elements[n].value.trim(), msg = (id, text) => { for (const k of ['sent', 'fail']) { const p = document.getElementById(k); p.hidden = k !== id; if (k === id) p.textContent = text; } };
    const drop = f.querySelector('.drop'), input = drop && drop.querySelector('input'); let files = [];
    const list = () => { const ul = drop.querySelector('ul'); ul.replaceChildren(...files.map((x, n) => { const li = el('li'), b = el('button', '', () => { files.splice(n, 1); list(); }), name = el('bdi'), size = el('small'); name.textContent = x.name; size.textContent = x.size > 1048576 ? (x.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(x.size / 1024)) + ' KB'; size.dir = 'ltr'; b.textContent = '×'; b.setAttribute('aria-label', C.t.remove + ' ' + x.name); li.append(name, size, b); return li; })); };
    const add = xs => { msg(); for (const x of xs) { if (!/\.(pdf|docx?|xlsx?|jpe?g|png|webp|heic|dwg|dxf)$/i.test(x.name)) { msg('fail', C.t.bad_type + ' ' + x.name); continue; } if (files.length >= 3 || files.reduce((a, y) => a + y.size, x.size) > 15 * 1048576) { msg('fail', C.t.too_big); break; } files.push(x); } list(); };
    if (drop) {
      input.onchange = () => { add(input.files); input.value = ''; };
      for (const e of ['dragover', 'dragleave', 'drop']) drop.addEventListener(e, x => { x.preventDefault(); drop.classList.toggle('over', e === 'dragover'); if (e === 'drop') add(x.dataTransfer.files); });
    }
    const text = () => [v('message'), '', v('name'), v('email'), v('phone')].filter((x, i) => x || i === 1).join('\n');
    const wa = f.querySelector('[value=wa]'); if (wa) wa.onclick = () => { if (f.reportValidity()) window.open(`https://wa.me/${C.wa}?text=` + encodeURIComponent((v('subject') ? v('subject') + '\n' : '') + text()), '_blank', 'noopener'); };
    const post = (url, data, on) => new Promise(done => { const x = new XMLHttpRequest(); x.open('POST', url); x.setRequestHeader('Accept', 'application/json'); x.timeout = 180000; if (on) x.upload.onprogress = e => e.lengthComputable && on(e.loaded / e.total); x.onloadend = () => { let r = {}; try { r = JSON.parse(x.responseText); } catch {} done({ ok: x.status >= 200 && x.status < 300, error: r.error }); }; x.send(data); });
    f.addEventListener('submit', async e => {
      e.preventDefault(); msg();
      if (!v('email') && !v('phone')) { msg('fail', C.t.need_contact); f.elements.email.focus(); return; }
      if (!C.box && !C.svc) { location.href = `mailto:${C.mail}?subject=` + encodeURIComponent(v('subject') || 'Website inquiry') + '&body=' + encodeURIComponent(text()); return; }
      const b = f.querySelector('[value=mail]'), bar = b.querySelector('i'), label = b.querySelector('span'), t0 = label.textContent, data = new FormData(f); b.disabled = true; label.textContent = C.t.sending;
      data.delete('files'); const copy = new FormData(); for (const k of ['name', 'email', 'phone', 'subject', 'message']) copy.set(k, v(k)); if (files.length) copy.set('documents', files.map(x => x.name).join(', ') + ' (see the platform)');
      files.forEach(x => data.append('files', x, x.name));
      const [a, c] = await Promise.all([C.box ? post(C.box, data, k => { bar.style.width = k * 100 + '%'; }) : { ok: false }, C.svc && !v('website') ? post(C.svc, copy) : { ok: false }]);
      b.disabled = false; bar.style.width = 0; label.textContent = t0;
      if (a.ok || c.ok) { msg('sent', a.ok || !files.length ? C.t.sent : C.t.sent_nofile); f.reset(); if (a.ok) files = []; if (drop) list(); }
      else msg('fail', { size: C.t.too_big, type: C.t.bad_type, fields: C.t.need_contact }[a.error] || C.t.not_sent);
      document.querySelector('#sent:not([hidden]),#fail:not([hidden])').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    });
  }
})();
