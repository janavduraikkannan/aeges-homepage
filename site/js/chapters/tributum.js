import { plainScene } from './default.js';

// Coins drift at different depths while the two pans of the balance settle level.
const scene = plainScene('tributum', { transition: 'halftone', color: '#c9a24a', length: 1.2 });
export default { ...scene, build(tl, root, mode, pinned) {
  const q = (s) => root.querySelectorAll(s);
  tl.from(q('.head'), { opacity: 0, y: 36, duration: 0.18, ease: 'power2.out' }, 0)
    .fromTo(q('.coin'), { y: (i) => 90 + (i % 4) * 80, rotation: (i) => -40 + i * 11 }, { y: (i) => -90 - (i % 4) * 80, rotation: (i) => 30 - i * 7, ease: 'none', duration: 1 }, 0);
  if (!pinned) return;
  tl.from(q('.pan.left'), { y: -90, duration: 0.5, ease: 'elastic.out(1, 0.6)' }, 0.05)
    .from(q('.pan.right'), { y: 90, duration: 0.5, ease: 'elastic.out(1, 0.6)' }, 0.05)
    .from(q('.price'), { opacity: 0, scale: 0.8, duration: 0.24, ease: 'power2.out' }, 0.1)
    .from(q('.tribute .plate'), { opacity: 0, y: 70, duration: 0.2, stagger: 0.07, ease: 'power2.out' }, 0.26)
    .from(q('.caesar'), { opacity: 0, x: 80, duration: 0.24, ease: 'power2.out' }, 0.34);
} };
