// Trackpad assist. A zone is a stretch of scroll that is no place to stop: a transition,
// a scene still assembling, or the gap between two frieze panels. When a gesture and its
// momentum end inside one, the page glides to a clean end of it. Any new input wins.
const QUIET = 150;

export function settleTarget(y, direction, zones, slack) {
  const zone = zones.find((z) => y > z.from + 1 && y < z.to - 1);
  if (!zone) return null;
  const give = Math.min(slack, (zone.to - zone.from) * 0.3);
  if (direction > 0) return y - zone.from < give ? zone.from : zone.to;
  return zone.to - y < give ? zone.to : zone.from;
}

export function startAssist({ zones, sideways, enabled }) {
  let timer = 0, frame = 0, armed = false, touching = false, direction = 1, last = scrollY;

  const stop = () => { cancelAnimationFrame(frame); frame = 0; clearTimeout(timer); };
  const wait = () => { clearTimeout(timer); timer = setTimeout(settle, QUIET); };

  function glide(to) {
    const from = scrollY, began = performance.now();
    const time = Math.min(900, Math.max(350, Math.abs(to - from) * 0.45));
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - began) / time));
      const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      scrollTo({ top: from + (to - from) * eased, behavior: 'instant' });
      frame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  }

  function settle() {
    if (touching) return;
    armed = false;
    if (!enabled()) return;
    const to = settleTarget(scrollY, direction, zones(), innerHeight * 0.15);
    if (to !== null) glide(Math.round(to));
  }

  const onWheel = (e) => {
    if (e.ctrlKey || !enabled()) return; // ctrl + wheel is pinch zoom
    stop();
    let move = e.deltaY;
    const across = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? sideways(e.deltaX) : null;
    if (across !== null) { e.preventDefault(); scrollBy({ top: across, behavior: 'instant' }); move = across; }
    if (move) direction = Math.sign(move);
    armed = true;
    wait();
  };
  const onScroll = () => {
    if (armed) { if (scrollY !== last) direction = Math.sign(scrollY - last); wait(); }
    last = scrollY;
  };
  const onTouchStart = () => { stop(); touching = true; armed = true; };
  const onTouchEnd = () => { touching = false; wait(); };
  const onOther = () => { stop(); armed = false; };

  const listen = [['wheel', onWheel, { passive: false }], ['scroll', onScroll, { passive: true }], ['touchstart', onTouchStart, { passive: true }],
    ['touchend', onTouchEnd, { passive: true }], ['touchcancel', onTouchEnd, { passive: true }], ['keydown', onOther], ['pointerdown', onOther]];
  for (const [type, fn, options] of listen) addEventListener(type, fn, options);

  return { cancel: onOther, destroy() { onOther(); for (const [type, fn] of listen) removeEventListener(type, fn); } };
}
