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
// Brand guide: replay the animated title.
document.getElementById('replay')?.addEventListener('click', () => { const t = document.querySelector('.title'); t.replaceWith(t.cloneNode(true)); });
