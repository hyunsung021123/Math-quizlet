// Timed playback of a single figure. Only figures that opt in start automatically.
export function readingTime(caption) {
  const spoken = caption.replace(/\$[^$]+\$/g, '수식하나');
  return Math.min(9500, Math.max(3800, 1400 + spoken.length * 105));
}

export function tween(from, to, fraction) {
  const t = fraction * fraction * (3 - 2 * fraction);
  const values = {};
  for (const [key, end] of Object.entries(to || {})) {
    const start = from[key];
    if (Number.isFinite(start) && Number.isFinite(end) && start !== end)
      values[key] = start + (end - start) * t;
  }
  return values;
}

// The OS preference controls interpolation. Captions still step forward like slides.
let motionOverride = null;
const motionChanges = new EventTarget();

export function mountPlayback({ root, bar, caption, frames, state, go, draw }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smooth = () => motionOverride ?? !reduced.matches;
  let running = true, visible = false, finished = false;
  let timer = 0, last = 0, elapsed = 0, start = null;
  root.classList.add('vz-lesson');
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'vz-btn vz-play';
  const speed = document.createElement('select');
  speed.className = 'vz-speed';
  speed.setAttribute('aria-label', '재생 속도');
  for (const n of [0.75, 1, 1.5, 2]) speed.add(new Option(n + '×', n, n === 1, n === 1));
  bar.prepend(play);
  bar.append(speed);
  bar.before(caption);
  const motion = document.createElement('input');
  motion.type = 'checkbox';
  if (frames.some(f => f.params)) {
    const label = document.createElement('label');
    label.className = 'vz-motion';
    label.append(motion,'점과 선의 움직임 보기');
    bar.after(label);
    motion.onchange = () => {
      motionOverride = motion.checked;
      motionChanges.dispatchEvent(new Event('change'));
      if (motion.checked && state.frame > 0) {
        go(0);
        manual();
        running = true;
        refresh();
      }
    };
  }
  const track = document.createElement('div');
  track.className = 'vz-track';
  const fill = document.createElement('div');
  track.append(fill);
  bar.before(track);
  const duration = frames.map(f=>readingTime(f.caption || ''));
  const allowed = () => visible && !document.hidden && running;
  function progress() {
    const portion = (state.frame + Math.min(1, elapsed / duration[state.frame])) / frames.length;
    fill.style.transform = 'scaleX(' + portion + ')';
  }
  function label() {
    play.textContent = finished ? '↻ 다시 보기' : running ? 'Ⅱ 일시 정지' : '▶ 재생';
  }
  function refresh() {
    cancelAnimationFrame(timer);
    last = 0;
    label();
    if (allowed()) timer = requestAnimationFrame(tick);
  }
  function tick(time) {
    if (!allowed() || !root.isConnected) return;
    elapsed += (last ? Math.min(time - last, 150) : 0) * Number(speed.value);
    last = time;
    if (elapsed >= duration[state.frame]) {
      if (state.frame === frames.length - 1) {
        finished = true;
        running = false;
        progress();
        label();
        return;
      }
      elapsed = 0;
      start = smooth() ? {...state.params} : null;
      go(state.frame + 1);
    }
    if (start) {
      const t = Math.min(1, elapsed / 1200);
      const values = tween(start, frames[state.frame].params, t);
      if (Object.keys(values).length) draw(values);
      else start = null;
      if (t === 1) start = null;
    }
    progress();
    timer = requestAnimationFrame(tick);
  }
  function manual() {
    running = finished = false;
    start = null;
    elapsed = 0;
    refresh();
    progress();
  }
  play.onclick = () => {
    if (finished) {
      go(0);
      manual();
    }
    running = !running;
    refresh();
  };
  const input = e => { if (e.target !== speed && e.target !== motion) manual(); };
  root.addEventListener('input', input);
  function preference() {
    motion.checked = smooth();
    if (start && !smooth()) {
      draw(frames[state.frame].params || {});
      start = null;
    }
  }
  preference();
  motionChanges.addEventListener('change', preference);
  reduced.addEventListener('change', preference);
  document.addEventListener('visibilitychange', refresh);
  const observer = new IntersectionObserver(entries => {
    const entry = entries.at(-1);
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.7;
    refresh();
  }, {rootMargin:'-155px 0px -70px 0px', threshold:[0,0.7]});
  observer.observe(caption);
  label();
  progress();
  return {manual,destroy() {
    cancelAnimationFrame(timer);
    observer.disconnect();
    root.removeEventListener('input', input);
    motionChanges.removeEventListener('change', preference);
    reduced.removeEventListener('change', preference);
    document.removeEventListener('visibilitychange', refresh);
  }};
}
