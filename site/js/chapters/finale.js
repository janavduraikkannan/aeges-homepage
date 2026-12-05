// Full colour at last: Minerva rises as the sun's rays open behind her.
export default {
  id: 'finale', length: 0, rest: 0, transition: 'shield', color: '#c9a24a',
  build(tl, root, mode) {
    const q = (s) => root.querySelector(s);
    tl.fromTo(q('.rays'), { rotation: -24 }, { rotation: 6, ease: 'none', duration: 1 }, 0)
      .from(q('.minerva'), { y: 120, scale: 0.92, duration: 1, ease: 'power2.out' }, 0)
      .from(root.querySelectorAll('.close > *'), { opacity: 0, y: 40, duration: 0.4, stagger: 0.12, ease: 'power2.out' }, 0.2);
  }
};
