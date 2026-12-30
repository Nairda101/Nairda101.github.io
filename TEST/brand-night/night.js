// Sound becomes picture: each .snd image starts as a sound wave, then the bars widen into the full frame.
{
  const NS = 'http://www.w3.org/2000/svg', N = 30;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const boxes = still || !('IntersectionObserver' in window) ? [] : [...document.querySelectorAll('.snd')];
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
  document.body.append(svg);
  const draw = (rects, t) => rects.forEach((r, i) => {
    const x = i / N, local = Math.min(1, Math.max(0, t * 1.5 - x * .5)), k = 1 - Math.pow(1 - local, 3);
    const wave = .1 + .5 * Math.abs(Math.sin(i * .55) * Math.cos(i * .21 + 1)), h = wave + (1 - wave) * k, w = (.42 + .62 * k) / N;
    r.setAttribute('x', x + (1 / N - w) / 2); r.setAttribute('width', w); r.setAttribute('y', (1 - h) / 2); r.setAttribute('height', h);
  });
  const jobs = new Map();
  boxes.forEach((box, n) => {
    const clip = document.createElementNS(NS, 'clipPath'); clip.id = 'snd' + n; clip.setAttribute('clipPathUnits', 'objectBoundingBox');
    const rects = Array.from({ length: N }, () => clip.appendChild(document.createElementNS(NS, 'rect')));
    draw(rects, 0); svg.append(clip); box.style.clipPath = `url(#snd${n})`; jobs.set(box, { rects, clip });
  });
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    const { rects, clip } = jobs.get(e.target); let start;
    const step = now => { start ??= now; const t = Math.min(1, (now - start - 250) / 1300); draw(rects, Math.max(0, t)); if (t < 1) requestAnimationFrame(step); else { e.target.style.clipPath = ''; clip.remove(); } };
    requestAnimationFrame(step);
  }), { threshold: .15 });
  boxes.forEach(b => seen.observe(b));
}
// Player: one track at a time, shown as its own waveform.
{
  const p = document.querySelector('.player');
  if (p) {
    const audio = p.querySelector('audio'), bars = [...p.querySelectorAll('.wave i')], seek = p.querySelector('input'), go = p.querySelector('.now button'), out = p.querySelector('output'), title = p.querySelector('.now span'), picks = [...p.querySelectorAll('.pick button')];
    const time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    let want = null;
    const paint = f => { bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < f)); seek.value = f * 100; };
    const play = () => audio.play().catch(() => { out.textContent = 'Could not play'; });
    const load = b => { picks.forEach(x => x.setAttribute('aria-current', x === b)); b.dataset.peaks.split(',').forEach((h, i) => bars[i].style.setProperty('--h', Math.max(3, h) + '%')); want = null; audio.src = b.dataset.src; title.textContent = b.querySelector('strong').textContent; out.textContent = b.dataset.len; paint(0); };
    picks.forEach(b => b.addEventListener('click', () => { load(b); play(); }));
    go.addEventListener('click', () => audio.paused ? play() : audio.pause());
    for (const ev of ['play', 'pause']) audio.addEventListener(ev, () => { go.textContent = audio.paused ? 'Play' : 'Pause'; });
    audio.addEventListener('loadedmetadata', () => { if (want !== null) { audio.currentTime = want * audio.duration; want = null; } });
    audio.addEventListener('timeupdate', () => { if (audio.duration && want === null) { paint(audio.currentTime / audio.duration); out.textContent = time(audio.currentTime); } });
    seek.addEventListener('input', () => { const f = seek.value / 100; paint(f); if (audio.duration) audio.currentTime = f * audio.duration; else { want = f; audio.load(); } });
    load(picks[0]);
  }
}
// Theatre prices by show length.
document.querySelectorAll('.toggle input').forEach(r => r.addEventListener('change', () => document.querySelectorAll('[data-junior]').forEach(b => { b.textContent = r.value === 'junior' ? b.dataset.junior : b.dataset.full; })));
// Background video: choose a show. Holds on the still image when reduced motion is on.
{
  const v = document.querySelector('.reel video'), picks = [...document.querySelectorAll('.shows [data-t]')], hold = document.getElementById('hold');
  if (v) {
    const go = () => v.play().catch(() => {});
    const show = () => { let on = null; picks.forEach(b => { if (v.currentTime >= +b.dataset.t && v.currentTime < +b.dataset.e) on = b; }); picks.forEach(b => b.setAttribute('aria-pressed', b === on)); };
    picks.forEach(b => b.addEventListener('click', () => { v.currentTime = +b.dataset.t + .05; go(); }));
    v.addEventListener('timeupdate', show); v.addEventListener('seeked', show);
    for (const ev of ['play', 'pause']) v.addEventListener(ev, () => { hold.textContent = v.paused ? 'Play video' : 'Pause video'; });
    hold.addEventListener('click', () => v.paused ? go() : v.pause());
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) go();
  }
}
// Mockup only: switch logo, colors and font on every page.
{
  const root = document.documentElement;
  const set = (k, val) => {
    root.dataset[k] = val; try { localStorage.setItem('amm-' + k, val); } catch {}
    if (k === 'logo') document.querySelectorAll('[data-use]').forEach(s => { s.setAttribute('viewBox', document.getElementById(s.dataset.use + val).getAttribute('viewBox').replace(/^\S+ \S+/, '0 0')); s.firstElementChild.setAttribute('href', '#' + s.dataset.use + val); });
    document.querySelectorAll(`.try [name=${k}]`).forEach(i => { i.checked = i.value === val; });
    document.querySelectorAll(`[data-set=${k}]`).forEach(b => { const on = b.value === val; b.textContent = on ? 'Showing now' : 'Try this one'; b.classList.toggle('quiet', on); b.closest('.opt').classList.toggle('on', on); });
  };
  for (const k of ['logo', 'color', 'font']) set(k, root.dataset[k]);
  document.querySelectorAll('.try input').forEach(i => i.addEventListener('change', () => set(i.name, i.value)));
  document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => set(b.dataset.set, b.value)));
}
