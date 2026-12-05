import { plainScene } from './default.js';

// Bronze tablets are hung one by one while the Sibyl leans into view.
const scene = plainScene('tabulae', { transition: 'lines', color: '#b98250', length: 1.1 });
export default { ...scene, build(tl, root, mode, pinned) {
  const q = (s) => root.querySelectorAll(s);
  tl.from(q('.head'), { opacity: 0, y: 36, duration: 0.18, ease: 'power2.out' }, 0)
    .fromTo(q('.slab'), { yPercent: 5, scale: 1.08 }, { yPercent: -5, scale: 1, ease: 'none', duration: 1 }, 0);
  if (!pinned) return;
  tl.from(q('.tablet'), { opacity: 0, y: -50, scale: 1.08, duration: 0.16, stagger: 0.07, ease: 'power3.in' }, 0.08)
    .from(q('.sibyl'), { opacity: 0, xPercent: 18, duration: 0.36, ease: 'power2.out' }, 0.05)
    .fromTo(q('.sibyl img'), { scale: 1.18 }, { scale: 1, ease: 'none', duration: 0.95 }, 0.05);
} };
