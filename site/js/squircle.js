const STEPS = 12;

export function squirclePath(w, h, r, n = 4) {
  const c = Math.max(0, Math.min(r, w / 2, h / 2));
  const curve = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = (i / STEPS) * Math.PI / 2;
    return [c * (1 - Math.cos(t) ** (2 / n)), c * (1 - Math.sin(t) ** (2 / n))];
  });
  // Math.cos(PI/2) is a hair above zero, so snap and clamp every coordinate into the box.
  const fix = (v, max) => +Math.min(max, Math.max(0, v)).toFixed(2);
  const points = [
    ...curve.map(([a, b]) => [a, b]),                       // top left
    ...curve.slice().reverse().map(([a, b]) => [w - a, b]), // top right
    ...curve.map(([a, b]) => [w - a, h - b]),               // bottom right
    ...curve.slice().reverse().map(([a, b]) => [a, h - b])  // bottom left
  ];
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${fix(x, w)} ${fix(y, h)}`).join(' ') + ' Z';
}

export function applySquircle(el, r) {
  const shape = () => { if (el.offsetWidth) el.style.clipPath = `path('${squirclePath(el.offsetWidth, el.offsetHeight, r)}')`; };
  new ResizeObserver(shape).observe(el, { box: 'border-box' });
  shape();
}
