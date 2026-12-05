const timers = new WeakMap();
export const DURATION = 700;

export function strike(button) {
  clearTimeout(timers.get(button));
  document.querySelectorAll('.burst').forEach((b) => b.remove());
  button.removeAttribute('data-striking');
  void button.offsetWidth; // restart the press from its first frame
  button.setAttribute('data-striking', '');
  const box = button.getBoundingClientRect();
  const burst = document.createElement('span');
  burst.className = 'burst';
  burst.setAttribute('aria-hidden', 'true');
  burst.style.left = `${box.left + box.width / 2}px`;
  burst.style.top = `${box.top + box.height / 2}px`;
  document.body.append(burst);
  timers.set(button, setTimeout(() => { button.removeAttribute('data-striking'); burst.remove(); }, DURATION));
}
