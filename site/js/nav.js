import { applySquircle } from './squircle.js';
import { strike } from './seal.js';

const LEAVE_AFTER = 150; // long enough to see the burst open, well before it fades out

export function initNav({ jumpTo, onActive }) {
  const chips = [...document.querySelectorAll('.chips .chip')];
  for (const chip of chips) applySquircle(chip, 18);
  for (const seal of document.querySelectorAll('.seal')) applySquircle(seal, 26);
  let leaving;
  for (const link of document.querySelectorAll('.signin, .seal')) {
    link.addEventListener('click', (event) => {
      strike(link);
      // A modified click opens elsewhere and leaves this page, and its burst, in place.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      clearTimeout(leaving);
      leaving = setTimeout(() => location.assign(link.href), LEAVE_AFTER);
    });
  }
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
