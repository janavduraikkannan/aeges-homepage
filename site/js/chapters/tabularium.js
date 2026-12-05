import { plainScene } from './default.js';

// Through the etched columns into the painted dome: the same building, from ink to colour.
const scene = plainScene('tabularium', { transition: 'lines', color: '#cf6f5c', length: 1.8 });
export default { ...scene, rest: 0.72, build(tl, root, mode, pinned) {
  const q = (s) => root.querySelectorAll(s);
  if (!pinned) { tl.from(q('.head'), { opacity: 0, y: 36, duration: 0.2, ease: 'power2.out' }, 0).fromTo(q('.dome'), { scale: 1.2 }, { scale: 1, ease: 'none', duration: 1 }, 0); return; }
  tl.fromTo(q('.portal'), { opacity: 1, scale: 1 }, { scale: 2.6, ease: 'power1.in', duration: 0.46 }, 0)
    .to(q('.portal'), { opacity: 0, duration: 0.18 }, 0.28)
    .fromTo(q('.dome'), { scale: 1.35 }, { scale: 1, ease: 'power1.out', duration: 0.72 }, 0)
    .from(q('.wing.left'), { xPercent: -100, duration: 0.3, ease: 'power2.out' }, 0.3)
    .from(q('.wing.right'), { xPercent: 100, duration: 0.3, ease: 'power2.out' }, 0.3)
    .from(q('.head'), { opacity: 0, y: 40, duration: 0.14, ease: 'power2.out' }, 0.36)
    .from(q('.archive .plate'), { opacity: 0, y: 60, duration: 0.14, stagger: 0.05, ease: 'power2.out' }, 0.42);
} };
