document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initHeaderScroll();
  initFooterYear();
  initMotionTargets();
  initReveal();
  initCountUp();
  initParallax();
  initScrollProgress();
  initSpotlight();
  initEventsCarousel();
  initSermonSearch();
  initAudioPlayers();
  initLazyEmbeds();
});

/* Keep video and map downloads away from the first screen. Native iframe lazy
   loading can start several screens ahead, before the page layout settles. */
function initLazyEmbeds() {
  const frames = document.querySelectorAll('iframe[data-src]');
  const load = (frame) => {
    frame.src = frame.dataset.src;
    frame.removeAttribute('data-src');
  };
  if (!('IntersectionObserver' in window)) {
    frames.forEach(load);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      load(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '400px 0px' });
  frames.forEach(frame => observer.observe(frame));
}

/* Mobile nav toggle */
function initNav() {
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('primaryNav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

/* Header shadow once the page has scrolled */
function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const nav = document.getElementById('primaryNav');
  let lastY = window.scrollY;
  // Slide the header away while reading down the page; bring it back on any upward scroll.
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 10);
    const menuOpen = nav && nav.classList.contains('is-open');
    const focusInside = header.contains(document.activeElement) && document.activeElement !== document.body;
    if (Math.abs(y - lastY) > 6) {
      header.classList.toggle('is-hidden', y > lastY && y > 480 && !menuOpen && !focusInside);
      lastY = y;
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* Footer copyright year */
function initFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.textContent = new Date().getFullYear();
}

/* Motion layer
   Everything below enhances a page that is already complete without JavaScript.
   Each effect is skipped for visitors who ask their system for reduced motion. */
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Mark the elements that animate into view, so the HTML stays free of
   presentation classes. Children of a group enter one after another. */
const REVEAL_TARGETS = [
  '.section-header', '.section-eyebrow + .section-title', '.welcome-intro', '.purpose-item',
  '.stat', '.theme-banner-text', '.theme-artwork', '.carousel', '.sermons-cta', '.video-wrap', '.partners',
  '.pastors-portrait', '.pastors-desk-grid > div:last-child', '.article-preview-grid > *', '.visit-card',
  '.contact-form-wrap', '.about-intro-grid > *', '.page-invitation > *',
  '.sermon-card', '.pastor-card', '.article-card', '.visit-time', '.visit-strip-heading'
];
const STAGGER_GROUPS = ['.program-grid', '.sermon-grid', '.pastors-grid', '.stats-row', '.welcome-purpose', '.visit-strip', '.article-preview-grid', '.contact-grid', '.page-invitation'];

function initMotionTargets() {
  if (prefersReducedMotion()) return;
  document.querySelectorAll(REVEAL_TARGETS.join(',')).forEach((el) => {
    if (el.closest('.hero, .page-hero, .event-slide')) return;
    // Avoid animating an element whose ancestor already animates.
    if (el.parentElement && el.parentElement.closest('.reveal')) return;
    el.classList.add('reveal');
  });
  document.querySelectorAll(STAGGER_GROUPS.join(',')).forEach((group) => {
    group.querySelectorAll(':scope > .reveal').forEach((child, i) => {
      child.style.setProperty('--reveal-delay', `${Math.min(i, 6) * 90}ms`);
    });
  });
}

/* Fade-in-on-scroll for elements marked .reveal */
function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  if (!('IntersectionObserver' in window) || prefersReducedMotion()) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('is-pending');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  items.forEach((el) => {
    el.classList.add('is-pending');
    observer.observe(el);
  });
}

/* Numbers marked data-count rise to their final value once, when they come
   into view. The HTML already holds the final value for no-JS visitors. */
function initCountUp() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length || !('IntersectionObserver' in window) || prefersReducedMotion()) return;

  const run = (el) => {
    const end = Number(el.dataset.count);
    const start = Number(el.dataset.countFrom || 0);
    const decimals = Number(el.dataset.decimals || 0);
    const duration = 1600;
    const startedAt = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = (start + (end - start) * eased).toFixed(decimals);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      run(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.6 });

  counters.forEach((el) => {
    el.textContent = Number(el.dataset.countFrom || 0).toFixed(Number(el.dataset.decimals || 0));
    observer.observe(el);
  });
}

/* Backgrounds that drift at a different speed from the page. Each entry is a
   selector and a speed; CSS reads the resulting --parallax offset. */
const PARALLAX_LAYERS = [
  ['.hero-image', 0.28],
  ['.page-hero-photo', -0.06],
  ['.theme-banner', 0.18],
  ['.portrait-arch', -0.05],
];

function initParallax() {
  if (prefersReducedMotion()) return;
  const layers = PARALLAX_LAYERS.flatMap(([selector, speed]) =>
    Array.from(document.querySelectorAll(selector), (el) => ({ el, speed })));
  if (!layers.length) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const viewport = window.innerHeight;
    layers.forEach(({ el, speed }) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > viewport + 200) return;
      // Offset from the point where the element's centre crosses the viewport's centre.
      const fromCentre = rect.top + rect.height / 2 - viewport / 2;
      const offset = el.classList.contains('hero-image') ? window.scrollY * speed : -fromCentre * speed;
      el.style.setProperty('--parallax', `${offset.toFixed(1)}px`);
    });
  };
  const request = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };
  update();
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
}

/* A thin reading-progress line along the bottom of the header. */
function initScrollProgress() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const bar = document.createElement('span');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  header.appendChild(bar);

  let ticking = false;
  const update = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    bar.style.setProperty('--progress', progress.toFixed(4));
  };
  update();
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
}

/* Cards catch a soft light that follows the pointer (mouse and trackpad only). */
function initSpotlight() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || prefersReducedMotion()) return;
  document.querySelectorAll('.program-card, .sermon-card, .visit-card, .pastor-card, .branches-card, .theme-artwork').forEach((card) => {
    card.classList.add('has-spotlight');
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    });
  });
}

/* Accessible events carousel: buttons, dots, keyboard arrows, touch/pointer swipe */
function initEventsCarousel() {
  const track = document.getElementById('eventsTrack');
  const dotsWrap = document.getElementById('eventsDots');
  const prevBtn = document.querySelector('.carousel-prev');
  const nextBtn = document.querySelector('.carousel-next');
  if (!track || !dotsWrap || !prevBtn || !nextBtn) return;

  const slides = Array.from(track.children);
  const viewport = track.parentElement;
  let index = 0;

  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('aria-label', `Go to event ${i + 1} of ${slides.length}`);
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  function update() {
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === index);
      dot.setAttribute('aria-current', String(i === index));
    });
    slides.forEach((slide, i) => {
      slide.inert = i !== index;
      slide.setAttribute('aria-hidden', String(i !== index));
      slide.setAttribute('aria-label', `Event ${i + 1} of ${slides.length}`);
    });
    viewport.style.height = `${slides[index].offsetHeight}px`;
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === slides.length - 1;
  }

  function goTo(target) {
    index = Math.max(0, Math.min(slides.length - 1, target));
    update();
  }

  prevBtn.addEventListener('click', () => goTo(index - 1));
  nextBtn.addEventListener('click', () => goTo(index + 1));

  viewport.setAttribute('tabindex', '0');
  viewport.setAttribute('role', 'group');
  viewport.setAttribute('aria-roledescription', 'carousel');
  viewport.setAttribute('aria-label', 'Past church gatherings; use the left and right arrow keys to browse');
  viewport.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.preventDefault();
    if (event.key === 'ArrowLeft') goTo(index - 1);
    if (event.key === 'ArrowRight') goTo(index + 1);
  });

  let startX = null;
  track.addEventListener('pointerdown', (event) => {
    startX = event.clientX;
  });
  track.addEventListener('pointerup', (event) => {
    if (startX === null) return;
    const diff = startX - event.clientX;
    if (Math.abs(diff) > 50) goTo(diff > 0 ? index + 1 : index - 1);
    startX = null;
  });
  track.addEventListener('pointercancel', () => { startX = null; });

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => {
      viewport.style.height = `${slides[index].offsetHeight}px`;
    });
    slides.forEach((slide) => observer.observe(slide));
  } else {
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('load', update);
  }
  update();
}

/* Client-side title search for the sermon grid */
function initSermonSearch() {
  const input = document.getElementById('sermonSearch');
  const grid = document.getElementById('sermonGrid');
  const empty = document.getElementById('sermonEmpty');
  const count = document.getElementById('sermonCount');
  if (!input || !grid) return;

  const cards = Array.from(grid.querySelectorAll('.sermon-card'));

  const filter = () => {
    const query = input.value.trim().toLowerCase();
    let visibleCount = 0;

    cards.forEach((card) => {
      const title = (card.dataset.title || card.textContent).toLowerCase();
      const isMatch = title.includes(query);
      card.hidden = !isMatch;
      if (isMatch) visibleCount += 1;
    });

    if (empty) empty.hidden = visibleCount !== 0;
    if (count) count.textContent = query
      ? `${visibleCount} of ${cards.length} sermons found`
      : `${cards.length} messages to encourage your faith`;
  };
  input.addEventListener('input', filter);
  filter();
}

/* Keep recordings from playing over each other. */
function initAudioPlayers() {
  const players = document.querySelectorAll('audio');
  players.forEach((player) => {
    player.addEventListener('play', () => {
      players.forEach((other) => {
        if (other !== player) other.pause();
      });
    });
  });
}
