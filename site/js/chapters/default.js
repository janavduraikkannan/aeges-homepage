// The plain scene: heading settles first, then the plates arrive one after another.
export function plainScene(id, { transition = 'halftone', color = '#e9ddc4', length = 1 } = {}) {
  return {
    id, length, rest: 0.7, transition, color,
    build(tl, root) {
      const q = (s) => root.querySelectorAll(s);
      const lead = q('.numeral, h2, .lede, .price');
      const rest = q('.plate, .note, .seal, blockquote');
      if (lead.length) tl.from(lead, { opacity: 0, y: 36, duration: 0.18, stagger: 0.03, ease: 'power2.out' }, 0);
      if (rest.length) tl.from(rest, { opacity: 0, y: 60, duration: 0.2, stagger: { amount: 0.36 }, ease: 'power2.out' }, 0.08);
    }
  };
}
