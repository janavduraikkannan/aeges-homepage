export function pickMode({ reducedMotion, width }) {
  if (reducedMotion) return 'still';
  return width < 820 ? 'compact' : 'full';
}
