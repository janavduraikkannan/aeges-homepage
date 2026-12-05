// Fully composed at the top of the page; scrolling closes in on the shield Minerva holds.
export default {
  id: 'opening', length: 1.2, rest: 0, transition: 'halftone', color: '#e9ddc4',
  build(tl, root, mode, pinned) {
    const q = (s) => root.querySelector(s);
    tl.to(q('.rays'), { rotation: 28, ease: 'none', duration: 1 }, 0);
    if (!pinned) return;
    tl.to(q('.pallas img'), { scale: mode === 'full' ? 2.1 : 1.7, ease: 'power1.in', duration: 0.9 }, 0.08)
      .to(q('.halo'), { scale: 1.5, opacity: 0, ease: 'power1.in', duration: 0.6 }, 0.08)
      .to(q('.garlands'), { yPercent: 70, ease: 'none', duration: 0.6 }, 0.1)
      .to(q('.intro'), { xPercent: -14, opacity: 0, ease: 'power1.inOut', duration: 0.3 }, 0.1);
  }
};
