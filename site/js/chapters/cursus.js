// The five stages pass as a frieze, read left to right, with padding and debrief closing it.
const BEGIN = 0.16, SPAN = 0.78;
const travelOf = (root) => { const frame = root.querySelector('.frame'), track = root.querySelector('.track'); return Math.max(0, track.scrollWidth - frame.clientWidth); };
export default {
  id: 'cursus', length: 3.4, rest: BEGIN,
  // Each panel's own resting place along the travel.
  stops(root) {
    const travel = travelOf(root), plates = [...root.querySelectorAll('.track .plate')];
    if (!travel || document.documentElement.dataset.mode !== 'full') return [];
    const first = plates[0].getBoundingClientRect().left;
    return plates.slice(1).map((p) => BEGIN + SPAN * Math.min(1, (p.getBoundingClientRect().left - first) / travel));
  },
  sideways: (root) => ({ travel: document.documentElement.dataset.mode === 'full' ? travelOf(root) : 0, span: SPAN }), transition: 'halftone', color: '#e9ddc4',
  build(tl, root, mode, pinned) {
    const q = (s) => root.querySelector(s);
    if (!pinned) {
      tl.from(q('.head'), { opacity: 0, y: 36, duration: 0.2, ease: 'power2.out' }, 0);
      return;
    }
    const track = q('.track');
    if (mode === 'full') {
      tl.to(track, { x: () => -travelOf(root), ease: 'none', duration: SPAN }, BEGIN)
        .fromTo(root.querySelectorAll('.art:not(.cut) img'), { xPercent: 3.5 }, { xPercent: -3.5, ease: 'none', duration: SPAN }, BEGIN)
        .fromTo(q('.rod .fill'), { scaleX: 0.02 }, { scaleX: 1, ease: 'none', duration: SPAN }, BEGIN);
    }
    tl.fromTo(q('.backdrop'), { scale: 1.12 }, { scale: 1, ease: 'none', duration: 1 }, 0)
      .from(q('.head'), { y: 26, duration: 0.1, ease: 'power2.out' }, 0);
  }
};
