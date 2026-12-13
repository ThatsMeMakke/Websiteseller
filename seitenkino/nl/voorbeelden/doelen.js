const intro = document.querySelector('#intro');
const links = [...document.querySelectorAll('.brief nav a')];
const steps = links.map(link => document.querySelector(link.hash));
const section = document.querySelector('.brief');
const track = section.parentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const lastIndex = links.length - 1;
let selected = -1;
let stride = 0;
let offset = 0;

function select(index) {
  if (selected === index) return;
  selected = index;
  links.forEach((link, position) => {
    link.setAttribute('aria-current', String(index === position));
    steps[position].hidden = index !== position;
  });
}

function measure() {
  track.classList.remove('sticky');
  const viewportHeight = document.documentElement.clientHeight;
  const maxHeight = Math.max(...links.map((_, index) => {
    select(index);
    return section.offsetHeight;
  }));
  const fits = !reduced.matches && maxHeight <= viewportHeight;
  stride = fits ? Math.round(viewportHeight * .45) : 0;
  offset = Math.max(0, Math.floor((viewportHeight - maxHeight) / 2));
  track.style.setProperty('--top', offset + 'px');
  track.style.setProperty('--size', maxHeight + 'px');
  track.style.setProperty('--travel', stride * lastIndex + 'px');
  track.classList.toggle('sticky', fits);
}

function progress() {
  if (!stride) return;
  const index = Math.round((offset - track.getBoundingClientRect().top) / stride);
  select(Math.min(lastIndex, Math.max(0, index)));
}

function go(index) {
  select(index);
  if (stride) window.scrollBy(0, track.getBoundingClientRect().top - offset + index * stride);
  else steps[index].scrollIntoView({ block: 'nearest' });
}

links.forEach((link, index) => link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  go(index);
}));

function layout() {
  const previous = selected;
  measure();
  if (stride) progress();
  else select(Math.max(0, previous));
}

select(0);
layout();
document.fonts.ready.then(() => {
  layout();
  const index = links.findIndex(link => link.hash === location.hash);
  if (index >= 0) go(index);
});
window.addEventListener('scroll', progress, { passive: true });
window.addEventListener('resize', layout);

const dialog = document.querySelector('dialog');
const movie = dialog.querySelector('video');
const full = dialog.querySelector('a');
const image = full.querySelector('img');
let resumeIntro = !reduced.matches && !navigator.connection?.saveData;
let introWasVisible = false;
new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) {
    if (resumeIntro && !reduced.matches && !navigator.connection?.saveData && !dialog.open) {
      intro.play().catch(() => { /* De bediening blijft beschikbaar. */ });
    }
  } else if (introWasVisible) {
    resumeIntro = !intro.paused;
    intro.pause();
  }
  introWasVisible = entry.isIntersecting;
}, { threshold: .25 }).observe(intro);

reduced.addEventListener('change', () => {
  if (reduced.matches) {
    resumeIntro = false;
    intro.pause();
  }
  layout();
});

document.querySelectorAll('[data-open]').forEach(link => link.addEventListener('click', event => {
  if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const id = link.dataset.open;
  movie.hidden = id !== 'film';
  full.hidden = !movie.hidden;
  if (movie.hidden) {
    image.alt = document.querySelector('#' + id + ' img').alt;
    image.src = full.href = link.href;
  } else {
    movie.poster = 'assets/film.webp';
    movie.src = link.href;
  }
  intro.pause();
  dialog.showModal();
  if (!movie.hidden) movie.play().catch(() => { /* De bediening blijft beschikbaar. */ });
}));

dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  movie.pause();
  movie.removeAttribute('src');
  movie.load();
});
