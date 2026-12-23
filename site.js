const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#primary-nav');

menuToggle.hidden = false;

function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
}

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
});

navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    closeMenu();
  }
});

document.querySelector('.site-header').addEventListener('keydown', (event) => {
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

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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
