import { plainScene } from './default.js';

// The counsellors are dealt like cards while the gilt sky turns behind them.
const scene = plainScene('concilium', { transition: 'lines', color: '#8fb4cc', length: 1.1 });
export default { ...scene, build(tl, root, mode, pinned) {
  const q = (s) => root.querySelectorAll(s);
  tl.fromTo(q('.sky'), { rotation: -5 }, { rotation: 5, ease: 'none', duration: 1 }, 0)
    .from(q('.head'), { opacity: 0, y: 36, duration: 0.18, ease: 'power2.out' }, 0);
  if (!pinned) return;
  tl.from(q('.counsel'), { opacity: 0, y: 120, rotation: (i) => [-7, 4, -4, 7][i], duration: 0.26, stagger: 0.1, ease: 'power3.out' }, 0.06)
    .from(q('.counsel .art img'), { yPercent: 16, duration: 0.3, stagger: 0.07, ease: 'power2.out' }, 0.14)
    .from(q('.note'), { opacity: 0, duration: 0.14 }, 0.52);
} };
