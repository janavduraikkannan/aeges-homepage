import { applySquircle } from './squircle.js';
import { strike } from './seal.js';

export function initNav({ jumpTo, onActive }) {
  const chips = [...document.querySelectorAll('.chips .chip')];
  for (const chip of chips) applySquircle(chip, 18);
  for (const seal of document.querySelectorAll('.seal')) applySquircle(seal, 26);
  for (const button of document.querySelectorAll('.signin, .seal')) button.addEventListener('click', () => strike(button));
  for (const link of document.querySelectorAll('.chips a[href^="#"]')) {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      jumpTo(link.hash.slice(1));
    });
  }
  onActive((id) => {
    for (const chip of chips) {
      if (chip.hash === `#${id}`) chip.setAttribute('aria-current', 'true');
      else chip.removeAttribute('aria-current');
    }
  });
}
