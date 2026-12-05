// The Roman mosaic turns into Caravaggio's shield, which then swallows the screen.
export default {
  id: 'aegis', length: 2.6, rest: 0.52, transition: 'shield', color: '#050303',
  stops: () => [1],
  build(tl, root, mode, pinned) {
    const q = (s) => root.querySelector(s), all = (s) => root.querySelectorAll(s);
    tl.from(q('.head'), { opacity: 0, y: 36, duration: 0.12, ease: 'power2.out' }, 0)
      .fromTo(q('.floor'), { rotation: -30 }, { rotation: 40, ease: 'none', duration: 1 }, 0);
    if (!pinned || mode !== 'full') return;
    const gorgon = q('.gorgon');
    const centre = () => innerWidth / 2 - (gorgon.offsetLeft + gorgon.offsetWidth / 2);
    tl.from(all('.guard .plate'), { opacity: 0, x: -60, duration: 0.14, stagger: 0.05, ease: 'power2.out' }, 0.06)
      .from(q('.note'), { opacity: 0, duration: 0.1 }, 0.3)
      .fromTo(q('.mosaic'), { scale: 0.7, rotation: -80 }, { scale: 1, rotation: 0, duration: 0.4, ease: 'power2.out' }, 0)
      .to(all('.head, .guard, .note'), { opacity: 0, x: -90, duration: 0.14, ease: 'power2.in' }, 0.6)
      .to(gorgon, { x: centre, scale: 1.15, duration: 0.2, ease: 'power2.inOut' }, 0.6)
      .to(q('.mosaic'), { opacity: 0, rotation: 50, duration: 0.16 }, 0.62)
      .fromTo(q('.shield'), { opacity: 0.001, rotation: -50 }, { opacity: 1, rotation: 0, duration: 0.18 }, 0.62)
      .to(gorgon, { scale: () => (Math.max(innerWidth, innerHeight) * 1.6) / gorgon.offsetWidth, duration: 0.18, ease: 'power3.in' }, 0.82);
  }
};
