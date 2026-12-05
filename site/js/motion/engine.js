import { pickMode } from './mode.js';
import { createCover } from './cover.js';
import { startAssist } from './assist.js';

// Fetch and decode each chapter's pictures a couple of screens early, so none is first decoded mid-scroll.
function warm(sections) {
  const seen = new IntersectionObserver((hits) => {
    for (const hit of hits) if (hit.isIntersecting) {
      seen.unobserve(hit.target);
      for (const img of hit.target.querySelectorAll('img')) { img.loading = 'eager'; img.decode().catch(() => {}); }
    }
  }, { rootMargin: '110% 0px' });
  for (const section of sections) seen.observe(section);
}

export function startEngine(chapters) {
  const { gsap, ScrollTrigger } = window;
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.id = 'cover';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const cover = createCover(canvas);
  const sections = chapters.map((c) => document.getElementById(c.id));
  const listeners = [];
  const touch = matchMedia('(pointer: coarse)');
  let context, triggers = new Map(), active = null, built = null, place = null, frame = 0, pending = 0;

  const mode = () => (gsap ? pickMode({ reducedMotion: reduce.matches, width: innerWidth }) : 'still');
  // A chapter is only pinned if all of it fits on one screen; otherwise pinning would cut text off.
  // Only the content counts: the art layers behind it bleed past the edges on purpose.
  const fits = (i) => {
    const stage = sections[i].querySelector('.stage');
    const bottoms = [...stage.children].filter((c) => !/absolute|fixed/.test(getComputedStyle(c).position)).map((c) => c.offsetTop + c.offsetHeight);
    return Math.max(...bottoms) + parseFloat(getComputedStyle(stage).paddingBottom) <= innerHeight + 2;
  };
  // Does the page still match what it was built for? A phone's toolbar sliding in or out is not a new screen.
  const stale = () => !built || mode() !== built.mode || innerWidth !== built.width
    || (innerHeight !== built.height && !(touch.matches && Math.abs(innerHeight - built.height) <= 150));

  function paint() {
    frame = 0;
    const middle = innerHeight / 2;
    let drawn = false, current = chapters[0].id;
    sections.forEach((section, i) => {
      const top = section.getBoundingClientRect().top;
      if (top <= middle) current = chapters[i].id;
      const p = 1 - top / innerHeight;
      if (i > 0 && !drawn && root.dataset.mode !== 'still' && p > 0 && p < 1) { cover.draw(chapters[i].transition, p, chapters[i].color); drawn = true; }
    });
    if (!drawn) cover.draw('halftone', 0, '#0b0a09');
    if (current !== active) { active = current; listeners.forEach((cb) => cb(current)); }
    // Noted only while the layout is the one that was built: after a resize the old numbers mean nothing.
    if (!stale()) place = where();
  }
  const schedule = () => { frame ||= requestAnimationFrame(paint); };

  function build() {
    const keep = place;
    context?.revert();
    triggers = new Map();
    const now = mode();
    root.dataset.mode = now;
    built = { mode: now, width: innerWidth, height: innerHeight };
    if (now !== 'still') {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
      ScrollTrigger.clearScrollMemory('manual');
      context = gsap.context(() => {
        chapters.forEach((chapter, i) => {
          const section = sections[i];
          const stage = section.querySelector('.stage');
          section.removeAttribute('data-flow');
          const pinned = chapter.length > 0 && fits(i);
          section.toggleAttribute('data-pinned', pinned);
          section.toggleAttribute('data-flow', !pinned); // set only after measuring, so it cannot affect what fits
          const timeline = gsap.timeline({ paused: false, scrollTrigger: pinned
            ? { trigger: section, pin: stage, start: 'top top', end: () => `+=${chapter.length * innerHeight}`, scrub: 0.35, invalidateOnRefresh: true }
            : { trigger: section, start: i === 0 ? 'top top' : 'top 85%', end: i === 0 ? 'bottom top' : 'top 15%', scrub: 0.35 } });
          chapter.build(timeline, section, now, pinned);
          timeline.set({}, {}, 1); // every timeline is exactly one unit long, so `rest` is a fraction
          triggers.set(chapter.id, { trigger: timeline.scrollTrigger, timeline, pinned });
        });
      });
      ScrollTrigger.refresh();
      catchUp();
    }
    if (keep) restore(keep);
    paint();
  }

  // Scrubbing eases toward the scroll position; after a jump the scenes must already be there.
  function catchUp() {
    ScrollTrigger?.update();
    for (const { trigger } of triggers.values()) trigger.getTween()?.progress(1);
  }

  const at = (entry, fraction) => entry.trigger.start + fraction * (entry.trigger.end - entry.trigger.start);
  const top = (i) => sections[i].getBoundingClientRect().top + scrollY;
  const restAt = (i) => { const entry = triggers.get(chapters[i].id); return entry?.pinned ? at(entry, chapters[i].rest) : top(i); };

  // Where a gesture should not come to rest: see assist.js.
  function zones() {
    const list = [];
    chapters.forEach((chapter, i) => {
      // The way into chapter I starts at the very top only while the opening is held; otherwise the opening is still being read.
      if (i > 0) list.push({ from: i === 1 && triggers.get(chapters[0].id)?.pinned ? 0 : Math.max(0, top(i) - innerHeight), to: restAt(i) });
      const entry = triggers.get(chapter.id);
      if (!entry?.pinned || !chapter.stops) return;
      let from = restAt(i);
      for (const fraction of chapter.stops(sections[i])) {
        const to = at(entry, fraction);
        if (to - from > 40) { list.push({ from, to }); from = to; }
      }
    });
    return list;
  }

  // A sideways swipe over a sideways scene moves it, finger for finger.
  function sideways(dx) {
    for (const [i, chapter] of chapters.entries()) {
      const entry = triggers.get(chapter.id);
      if (!entry?.pinned || !chapter.sideways || scrollY < entry.trigger.start - 1 || scrollY > entry.trigger.end + 1) continue;
      const { travel, span } = chapter.sideways(sections[i]);
      if (travel > 0) return dx * (span * (entry.trigger.end - entry.trigger.start)) / travel;
    }
    return null;
  }

  // Where the reader is, in terms that survive a change of layout: a chapter, and how far through it.
  // f below 0 is the way in from the chapter before; above 1, the way out of a held scene.
  function where() {
    const i = Math.max(0, chapters.findIndex((c) => c.id === active));
    const box = sections[i].getBoundingClientRect();
    const entry = triggers.get(chapters[i].id);
    const pinned = !!entry?.pinned;
    let f = -box.top / Math.max(1, box.height);
    if (box.top > 0) f = -box.top / innerHeight;
    else if (pinned) f = scrollY > entry.trigger.end ? 1 + (scrollY - entry.trigger.end) / innerHeight : (scrollY - entry.trigger.start) / (entry.trigger.end - entry.trigger.start);
    return { id: chapters[i].id, f, pinned };
  }
  function restore({ id, f, pinned }) {
    const i = chapters.findIndex((c) => c.id === id);
    if (i < 0) return;
    const entry = triggers.get(id);
    let y;
    if (f < 0) y = top(i) + f * innerHeight;
    else if (!entry?.pinned) y = pinned ? top(i) : top(i) + f * sections[i].offsetHeight;
    else if (!pinned) y = restAt(i);
    else y = f > 1 ? entry.trigger.end + (f - 1) * innerHeight : at(entry, f);
    scrollTo({ top: Math.ceil(y), behavior: 'instant' });
    if (root.dataset.mode !== 'still') catchUp();
  }

  function jumpTo(id) {
    const i = chapters.findIndex((c) => c.id === id);
    if (i < 0) return;
    assist.cancel();
    scrollTo({ top: Math.ceil(restAt(i)), behavior: 'instant' });
    if (root.dataset.mode !== 'still') catchUp();
    paint();
  }

  // Keyboard focus must never land on something a scene has not revealed yet.
  function onFocus(event) {
    const section = event.target.closest?.('section.chapter');
    if (!section || root.dataset.mode === 'still' || !event.target.matches(':focus-visible')) return;
    requestAnimationFrame(() => {
      if (triggers.get(section.id)?.pinned) jumpTo(section.id);
      else event.target.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  }
  const onResize = () => { clearTimeout(pending); pending = setTimeout(() => { if (stale()) build(); else schedule(); }, 200); };

  // The browser's own scroll memory is measured against a page with nothing held yet, so keep our own.
  history.scrollRestoration = 'manual';
  const KEY = 'aeges:place';
  const kind = performance.getEntriesByType('navigation')[0]?.type;
  let returning = null;
  if (kind === 'reload' || kind === 'back_forward') { try { returning = JSON.parse(sessionStorage.getItem(KEY)); } catch {} }
  const remember = () => { try { sessionStorage.setItem(KEY, JSON.stringify(place)); } catch {} };
  const moved = () => { returning = null; };
  const MOVES = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  addEventListener('pagehide', remember);
  for (const type of MOVES) addEventListener(type, moved, { passive: true });
  const comeBack = () => { if (returning) { restore(returning); paint(); } };

  const assist = startAssist({ zones, sideways, enabled: () => root.dataset.mode !== 'still' });
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', onResize);
  reduce.addEventListener('change', build);
  document.addEventListener('focusin', onFocus);
  build();
  comeBack();
  // Web fonts change text height, which changes what fits; pictures are only fetched ahead once that is settled.
  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    build();
    if (returning) comeBack(); else if (location.hash) jumpTo(location.hash.slice(1));
    warm(sections.slice(1));
  });

  return {
    jumpTo,
    onActive(cb) { listeners.push(cb); if (active) cb(active); },
    destroy() {
      removeEventListener('scroll', schedule); removeEventListener('resize', onResize);
      reduce.removeEventListener('change', build); document.removeEventListener('focusin', onFocus);
      removeEventListener('pagehide', remember);
      for (const type of MOVES) removeEventListener(type, moved);
      assist.destroy(); context?.revert(); cover.destroy(); canvas.remove();
    }
  };
}
