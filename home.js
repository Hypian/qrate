// Homepage viewfinder: pick a frame from the contact sheet to show it in the hero.
(() => {
  const root = document.querySelector('[data-viewfinder]');
  if (!root) return;
  const img = root.querySelector('[data-frame-img]');
  const caption = root.querySelector('[data-frame-caption]');
  const thumbs = [...root.querySelectorAll('.hq-thumb')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const show = (thumb) => {
    if (thumb.getAttribute('aria-pressed') === 'true') return;
    thumbs.forEach((t) => t.setAttribute('aria-pressed', String(t === thumb)));
    const next = new Image();
    next.src = thumb.dataset.src;
    const apply = () => {
      img.src = thumb.dataset.src;
      img.srcset = `${thumb.dataset.src} 1000w, ${thumb.dataset.full} 1920w`;
      img.alt = thumb.dataset.alt;
      img.style.objectPosition = thumb.dataset.pos || '50% 50%';
      caption.textContent = thumb.dataset.alt;
      if (!reduce.matches) {
        img.classList.remove('is-swapping');
        void img.offsetWidth;
        img.classList.add('is-swapping');
      }
    };
    (next.decode ? next.decode() : Promise.resolve()).then(apply, apply);
  };

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('click', () => show(thumb));
    thumb.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const to = thumbs[(i + (e.key === 'ArrowRight' ? 1 : thumbs.length - 1)) % thumbs.length];
      to.focus();
      show(to);
    });
  });
})();
