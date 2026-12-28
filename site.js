const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#primary-nav');
const header = document.querySelector('.site-header');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
let reloadIndicator;

if (isReload && !reducedMotion.matches) {
  reloadIndicator = document.createElement('div');
  reloadIndicator.className = 'reload-indicator';
  reloadIndicator.setAttribute('aria-hidden', 'true');
  document.body.prepend(reloadIndicator);

  reloadIndicator.addEventListener('animationend', (event) => {
    if (event.target === reloadIndicator && event.animationName === 'reload-fade') {
      reloadIndicator.remove();
    }
  });
  window.setTimeout(() => reloadIndicator.remove(), 900);
}

menuToggle.hidden = false;

function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
}

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  if (!isOpen && !reducedMotion.matches) {
    navigation.animate(
      [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }],
      { duration: 220, easing: 'ease-out' }
    );
  }
});

navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    closeMenu();
  }
});

header.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuToggle.focus();
  }
});

const calendar = document.querySelector('.calendar');

if (calendar) {
  const lagosDate = new Intl.DateTimeFormat('en-NG', {
    timeZone: 'Africa/Lagos', year: 'numeric', month: 'numeric', day: 'numeric',
  });
  const monthLabel = new Intl.DateTimeFormat('en-NG', {
    timeZone: 'UTC', month: 'long', year: 'numeric',
  });
  const fullDate = new Intl.DateTimeFormat('en-NG', {
    timeZone: 'UTC', dateStyle: 'full',
  });
  const monthHeading = calendar.querySelector('.calendar-month');
  const dateRows = calendar.querySelector('tbody');
  function getLagosDate() {
    return Object.fromEntries(lagosDate.formatToParts(new Date())
      .filter(({ type }) => type !== 'literal')
      .map(({ type, value }) => [type, Number(value)]));
  }

  const initialDate = getLagosDate();
  const displayed = new Date(Date.UTC(initialDate.year, initialDate.month - 1, 1));

  function renderCalendar() {
    const today = getLagosDate();
    const year = displayed.getUTCFullYear();
    const month = displayed.getUTCMonth();
    const offset = (displayed.getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const weeks = Math.ceil((offset + days) / 7);

    monthHeading.textContent = monthLabel.format(displayed);
    dateRows.replaceChildren();

    for (let week = 0; week < weeks; week++) {
      const row = dateRows.insertRow();
      for (let column = 0; column < 7; column++) {
        const cell = row.insertCell();
        const day = week * 7 + column - offset + 1;
        if (day < 1 || day > days) continue;

        cell.textContent = day;
        cell.setAttribute('aria-label', fullDate.format(new Date(Date.UTC(year, month, day))));
        if (year === today.year && month === today.month - 1 && day === today.day) {
          cell.setAttribute('aria-current', 'date');
        }
      }
    }
  }

  for (const button of calendar.querySelectorAll('[data-month]')) {
    button.addEventListener('click', () => {
      displayed.setUTCMonth(displayed.getUTCMonth() + Number(button.dataset.month));
      renderCalendar();
    });
  }

  calendar.querySelector('.calendar-today').addEventListener('click', () => {
    const today = getLagosDate();
    displayed.setUTCFullYear(today.year, today.month - 1, 1);
    renderCalendar();
  });

  renderCalendar();
  calendar.hidden = false;
}

let scrollFrame;

function updateScrollProgress() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    const pageHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = pageHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / pageHeight)) : 0;
    header.style.setProperty('--scroll-progress', progress);
    scrollFrame = undefined;
  });
}

window.addEventListener('scroll', updateScrollProgress, { passive: true });
window.addEventListener('resize', updateScrollProgress);
document.addEventListener('toggle', updateScrollProgress, true);
updateScrollProgress();

function reveal(element, delay = 0, offset = 20) {
  element.animate(
    [{ opacity: 0.18, transform: 'translateY(' + offset + 'px)' }, { opacity: 1, transform: 'none' }],
    { duration: 560, delay, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' }
  );
}

function writeHeading(heading) {
  const original = [...heading.childNodes];
  const label = heading.textContent.trim();
  const letters = [];
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  visual.append(...original.map((node) => node.cloneNode(true)));

  const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) {
    textNodes.push(walker.currentNode);
  }

  for (const node of textNodes) {
    const fragment = document.createDocumentFragment();
    for (const character of node.data) {
      if (/\s/.test(character)) {
        fragment.append(character);
        continue;
      }

      const letter = document.createElement('span');
      letter.className = 'heading-letter';
      letter.textContent = character;
      fragment.append(letter);
      letters.push(letter);
    }
    node.replaceWith(fragment);
  }

  if (!letters.length) return;

  const delay = reloadIndicator?.isConnected ? 520 : 0;
  const interval = Math.min(34, 780 / letters.length);
  letters.forEach((letter, index) => {
    letter.style.setProperty('--letter-delay', delay + index * interval + 'ms');
  });

  heading.setAttribute('aria-label', label);
  heading.replaceChildren(visual);
  window.setTimeout(() => {
    heading.replaceChildren(...original);
    heading.removeAttribute('aria-label');
  }, Math.ceil(delay + letters.length * interval + 90));
}

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const intro = document.querySelectorAll('.hero-copy > :not(h1), .hero-figure, .page-hero p:not(.photo-credit), .page-photo');
  intro.forEach((element, index) => reveal(element, index * 65));

  const headingObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      headingObserver.unobserve(entry.target);
      if (!reducedMotion.matches) writeHeading(entry.target);
    }
  }, { rootMargin: '0px 0px 12px 0px' });

  for (const heading of document.querySelectorAll('main h1, main h2:not(#calendar-title)')) {
    headingObserver.observe(heading);
  }

  const observer = new IntersectionObserver((entries) => {
    let index = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!reducedMotion.matches && !entry.target.matches(':focus-within')) {
        reveal(entry.target, Math.min(index++ * 55, 165));
      }
    }
  }, { threshold: 0.12 });

  for (const element of document.querySelectorAll(
    '.section-heading, .service, .about-photo, .about-copy, .partner-carousel, .client-directory, .testimonials figure, .contact-inner, .page-prose, .calendar'
  )) {
    observer.observe(element);
  }
}

for (const details of document.querySelectorAll('.service details, .client-directory')) {
  details.addEventListener('toggle', () => {
    if (details.open && !reducedMotion.matches) {
      reveal(details.querySelector('ul'), 0, 8);
    }
  });
}

const heroPhoto = document.querySelector('.hero-figure');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

if (heroPhoto) {
  const resetPhoto = () => {
    heroPhoto.style.removeProperty('--photo-x');
    heroPhoto.style.removeProperty('--photo-y');
  };

  heroPhoto.addEventListener('pointermove', (event) => {
    if (reducedMotion.matches || !finePointer.matches) return;
    const bounds = heroPhoto.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    heroPhoto.style.setProperty('--photo-x', x * -12 + 'px');
    heroPhoto.style.setProperty('--photo-y', y * -12 + 'px');
  });

  heroPhoto.addEventListener('pointerleave', resetPhoto);
  reducedMotion.addEventListener('change', resetPhoto);
  finePointer.addEventListener('change', resetPhoto);
}

for (const carousel of document.querySelectorAll('.partner-carousel')) {
  const track = carousel.querySelector('.partner-track');
  const controls = carousel.querySelector('.carousel-controls');
  const autoplay = controls.querySelector('[data-autoplay]');
  let playing = !reducedMotion.matches;
  let visible = false;
  let timer;

  function move(direction) {
    const end = track.scrollWidth - track.clientWidth;
    const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
    let next = track.scrollLeft + step * direction;

    if (direction > 0 && track.scrollLeft >= end - 2) next = 0;
    if (direction < 0 && track.scrollLeft <= 2) next = end;

    track.scrollTo({ left: next, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function updateAutoplay() {
    autoplay.textContent = playing ? 'Pause' : 'Play';
    autoplay.setAttribute('aria-label', playing ? 'Pause image rotation' : 'Play image rotation');
  }

  function scheduleAutoplay(delay = 3200) {
    window.clearTimeout(timer);
    if (!playing || !visible || document.hidden) return;

    timer = window.setTimeout(() => {
      move(1);
      scheduleAutoplay();
    }, delay);
  }

  for (const button of controls.querySelectorAll('[data-slide]')) {
    button.addEventListener('click', () => {
      move(Number(button.dataset.slide));
      scheduleAutoplay();
    });
  }

  autoplay.addEventListener('click', () => {
    playing = !playing;
    updateAutoplay();
    scheduleAutoplay(1050);
  });

  reducedMotion.addEventListener('change', (event) => {
    if (event.matches) {
      playing = false;
      updateAutoplay();
      scheduleAutoplay();
    }
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    scheduleAutoplay(1050);
  }).observe(track);

  document.addEventListener('visibilitychange', () => scheduleAutoplay(1050));
  for (const event of ['pointerdown', 'wheel', 'keydown']) {
    track.addEventListener(event, () => scheduleAutoplay(), { passive: true });
  }

  updateAutoplay();
  controls.hidden = false;
}
