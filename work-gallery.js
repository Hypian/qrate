/* Homepage "What we make" photo-card carousel.
   Native scroll-snap does the work; GSAP (when present and motion is allowed)
   adds eased glides, an entrance as the section scrolls in, and caption reveals. */
(() => {
  const gallery = document.querySelector('[data-work-gallery]');
  if (!gallery) return;
  const track = gallery.querySelector('.wm-track');
  const cards = [...track.querySelectorAll('.wm-card')];
  if (cards.length < 2) return;
  const controls = gallery.querySelector('.wm-controls');
  const prev = gallery.querySelector('[data-prev]');
  const next = gallery.querySelector('[data-next]');
  const toggle = gallery.querySelector('[data-autoplay]');
  const count = gallery.querySelector('.wm-count');
  const bar = gallery.querySelector('.wm-progress span');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = n => String(n).padStart(2, '0');
  const interval = 6000;
  let stopped = reduce.matches;
  let hovered = false;
  let inView = !('IntersectionObserver' in window);
  let timer, glide, aim = 0, active = 0;

  const canAnimate = () => !!window.gsap && !reduce.matches;
  const max = () => Math.max(0, track.scrollWidth - track.clientWidth);
  const leftOf = i => Math.min(max(), cards[i].offsetLeft - cards[0].offsetLeft);
  const indexAt = left => {
    if (left >= max() - 2) return cards.length - 1;
    let best = 0;
    cards.forEach((c, i) => { if (Math.abs(leftOf(i) - left) < Math.abs(leftOf(best) - left)) best = i; });
    return best;
  };

  const reveal = card => {
    if (!canAnimate()) return;
    const bits = card.querySelectorAll('.wm-client, h3, .wm-copy, .wm-chips li, .wm-link');
    gsap.killTweensOf(bits);
    gsap.fromTo(bits, { y: 16, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: .6, ease: 'power3.out', stagger: .05, delay: .25,
      clearProps: 'transform,opacity,visibility',
    });
  };

  const sync = () => {
    const left = glide ? aim : track.scrollLeft;
    const i = indexAt(left);
    const text = `<b>${fmt(i + 1)}</b> / ${fmt(cards.length)}`;
    if (count.innerHTML !== text) count.innerHTML = text;
    prev.disabled = left <= 2;
    next.disabled = left >= max() - 2;
    const p = max() ? track.scrollLeft / max() : 1;
    bar.style.transform = `scaleX(${1 / cards.length + p * (1 - 1 / cards.length)})`;
    if (i !== active) { active = i; if (!glide) reveal(cards[i]); }
    cards.forEach((c, n) => { c.classList.toggle('is-active', n === active); c.classList.toggle('is-before', n < active); });
  };

  const stopGlide = () => {
    if (!glide) return;
    glide.kill();
    glide = null;
    track.style.scrollSnapType = '';
  };
  const goTo = (i, duration = .9) => {
    i = Math.max(0, Math.min(cards.length - 1, i));
    const left = leftOf(i);
    if (!canAnimate()) {
      track.scrollTo({ left, behavior: reduce.matches ? 'auto' : 'smooth' });
      return;
    }
    stopGlide();
    aim = left;
    const target = indexAt(left);
    if (target !== active) { active = target; reveal(cards[target]); }
    track.style.scrollSnapType = 'none';
    glide = gsap.to(track, {
      scrollLeft: left, duration, ease: 'power3.inOut',
      onUpdate: sync,
      onComplete: () => { glide = null; track.style.scrollSnapType = ''; sync(); },
    });
    sync();
  };
  const current = () => indexAt(glide ? aim : track.scrollLeft);
  const move = dir => {
    const left = glide ? aim : track.scrollLeft;
    if ((dir < 0 && left <= 2) || (dir > 0 && left >= max() - 2)) return;
    goTo(current() + dir);
  };

  const schedule = () => {
    clearTimeout(timer);
    if (stopped || hovered || !inView || document.hidden || gallery.contains(document.activeElement) || max() <= 2) return;
    timer = setTimeout(() => {
      const atEnd = (glide ? aim : track.scrollLeft) >= max() - 2;
      if (atEnd) goTo(0, 1.4); else goTo(current() + 1);
      schedule();
    }, interval);
  };
  const setStopped = value => {
    stopped = value;
    toggle.textContent = stopped ? 'Play' : 'Pause';
    toggle.setAttribute('aria-label', stopped ? 'Play automatic project rotation' : 'Pause automatic project rotation');
    schedule();
  };
  const manual = dir => { setStopped(true); move(dir); };

  // A card at the side comes into focus first; a second click opens it.
  cards.forEach((card, i) => card.addEventListener('click', e => {
    const r = card.getBoundingClientRect(), t = track.getBoundingClientRect();
    if (i === active || (r.left >= t.left - 2 && r.right <= t.right + 2 && i > active)) return; // fully in view: open it
    e.preventDefault();
    setStopped(true);
    goTo(i);
  }));
  prev.addEventListener('click', () => manual(-1));
  next.addEventListener('click', () => manual(1));
  toggle.addEventListener('click', () => setStopped(!stopped));
  track.addEventListener('scroll', () => { if (!glide) sync(); }, { passive: true });
  track.addEventListener('pointerdown', () => { stopGlide(); setStopped(true); }, { passive: true });
  track.addEventListener('wheel', e => { if (e.deltaX || e.shiftKey) { stopGlide(); setStopped(true); } }, { passive: true });
  track.addEventListener('keydown', e => {
    if (e.target !== track || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    manual(e.key === 'ArrowLeft' ? -1 : 1);
  });
  gallery.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { hovered = true; schedule(); } });
  gallery.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') { hovered = false; schedule(); } });
  gallery.addEventListener('focusin', schedule);
  gallery.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener('change', e => { if (e.matches) { stopGlide(); setStopped(true); } });
  new ResizeObserver(() => { sync(); schedule(); }).observe(track);

  /* Entrance: cards rise in one after another the first time the section shows */
  let entered = false;
  const enter = () => {
    if (entered || !canAnimate()) return;
    entered = true;
    gsap.from(cards, { y: 70, autoAlpha: 0, duration: 1.1, ease: 'power3.out', stagger: .1, clearProps: 'transform,opacity,visibility,transition',
      onStart() { cards.forEach(c => { c.style.transition = 'none'; }); } });
    cards.forEach((c, i) => {
      const img = c.querySelector('.wm-img');
      const z = parseFloat(getComputedStyle(img).getPropertyValue('--z')) || 1.12;
      gsap.fromTo(img, { scale: z + .25, transition: 'none' },
        { scale: z, duration: 1.7, ease: 'expo.out', delay: i * .1, clearProps: 'transform,transition' });
    });
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .35;
      if (entry.isIntersecting) enter();
      schedule();
    }, { threshold: [0, .35] }).observe(track);
  }

  controls.hidden = false;
  gallery.classList.add('wm-ready');
  sync();
  setStopped(stopped);
})();
