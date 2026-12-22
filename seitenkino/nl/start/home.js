const find = selector => document.querySelector(selector);
const menu = find('#toggle');
const setMenu = open => menu.setAttribute('aria-expanded', String(open));
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => { if (!menu.contains(event.target)) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const narrow = matchMedia('(max-width:760px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const automatic = () => !reducedMotion.matches && !navigator.connection?.saveData;
const hero = find('#werk');
const heroButton = find('.play');
const scene = find('#wandel');
const bar = find('.bar');
const range = bar.querySelector('input');
const [sceneButton, before, after] = bar.querySelectorAll('button');
const endFrame = Number(range.max);
const framesPerSecond = 24;
let nextFrame;

if (narrow.matches) {
  hero.dataset.src = '/start/mobil.mp4';
  hero.poster = '/start/mobil.webp';
}

function prepare(video) {
  if (!video.hasAttribute('src')) video.src = video.dataset.src;
}

function bindPlayback(video, button, label) {
  function update() {
    button.textContent = video.paused ? '▶' : 'Ⅱ';
    button.setAttribute('aria-label', label + (video.paused ? ' afspelen' : ' pauzeren'));
  }
  video.addEventListener('play', update);
  video.addEventListener('pause', update);
  video.addEventListener('ended', update);
  update();
}

bindPlayback(hero, heroButton, 'Achtergrondfilm');
bindPlayback(scene, sceneButton, 'Verandering');
heroButton.hidden = bar.hidden = false;

function playHero() {
  prepare(hero);
  hero.play().catch(() => {});
}

function seek(frame) {
  nextFrame = frame;
  range.value = frame;
  prepare(scene);
  if (scene.readyState > 0) applyFrame();
}

function applyFrame() {
  if (nextFrame === undefined) return;
  scene.currentTime = nextFrame / framesPerSecond;
  nextFrame = undefined;
}

function playScene() {
  if (scene.ended || Number(range.value) === endFrame) seek(0);
  prepare(scene);
  scene.play().catch(() => {});
}

function observePlayback(video, action, threshold = 0) {
  let started = false;
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
    else if (!started && automatic()) {
      started = true;
      action();
    }
  }, { threshold }).observe(video);
}

observePlayback(hero, playHero);
observePlayback(scene, playScene, .45);
heroButton.onclick = () => { if (hero.paused) playHero(); else hero.pause(); };
sceneButton.onclick = () => { if (scene.paused) playScene(); else scene.pause(); };
scene.addEventListener('loadedmetadata', applyFrame);
scene.addEventListener('timeupdate', () => { range.value = Math.round(scene.currentTime * framesPerSecond); });
for (const [button, frame] of [[before, 0], [after, endFrame]]) {
  button.onclick = () => { scene.pause(); seek(frame); };
}
range.oninput = () => { scene.pause(); seek(Number(range.value)); };

const services = [...document.querySelectorAll('#leistungen details')];
const trades = [...document.querySelectorAll('[data-trade]')];
const stage = find('#stage');
const desktop = stage.parentElement;
const figure = stage.querySelector('figure');
const campaign = find('#campaign');
const film = find('#spot');
const captions = film.querySelector('track');
const picture = find('#enlarge');
const poster = find('#poster');
const example = find('#example');
const zoom = find('#zoom');
let service = 0;
let trade = trades[0];
let zoomTrigger;

function place() {
  const target = narrow.matches ? services[service] : desktop;
  if (stage.parentElement !== target) target.append(stage);
}

const projectRoute = () => '/nl/voorbeelden/' + trade.dataset.trade + '/';
const mediaRoute = file => projectRoute() + 'assets/' + file;
const mediaLabel = () => service === 3 ? 'Voorbeeld van een vacaturepagina' : 'Wervingsposter';

function showCampaign() {
  film.pause();
  film.removeAttribute('src');
  film.load();
  captions.removeAttribute('src');
  figure.hidden = service !== 0;
  campaign.hidden = !figure.hidden;
  if (campaign.hidden) return;

  scene.pause();
  if(window.skShow(trade,service))return;
  example.href = projectRoute();
  const isFilm = service === 1;
  film.hidden = poster.hidden = !isFilm;
  picture.hidden = isFilm;
  if (isFilm) {
    film.setAttribute('aria-label', 'Reclamefilm ' + trade.textContent);
    film.poster = mediaRoute('film-klein.webp');
    captions.src = mediaRoute('ondertitels.vtt');
    film.src = mediaRoute('spot.mp4');
  } else {
    const image = picture.querySelector('img');
    image.src = mediaRoute(service === 3 ? 'seite.webp' : 'plakat-klein.webp');
    image.alt = mediaLabel() + ' voor ' + trade.textContent;
    picture.querySelector('span').textContent = 'Vergroot de afbeelding ↗';
  }
}

services.forEach((details, index) => {
  const summary = details.querySelector('summary');
  summary.onclick = event => {
    event.preventDefault();
    service = index;
    services.forEach(section => { section.open = section === details; });
    place();
    showCampaign();
    if (narrow.matches) summary.scrollIntoView({ block: 'start' });
  };
});

trades.forEach(button => {
  button.onclick = () => {
    trade = button;
    trades.forEach(item => item.setAttribute('aria-pressed', String(item === trade)));
    showCampaign();
  };
});
place();
narrow.addEventListener('change', place);
new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) film.pause(); }).observe(stage);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) [hero, scene, film].forEach(video => video.pause());
});

function enlarge(event) {
  film.pause();
  zoomTrigger = event.currentTarget;
  if(window.skZoom(trade,service))return;
  const image = zoom.querySelector('img');
  image.src = mediaRoute(service === 3 ? 'seite.webp' : 'plakat.webp');
  image.alt = mediaLabel() + ' voor ' + trade.textContent;
  const original = zoom.querySelector('a');
  original.href = service === 3 ? image.src : projectRoute() + 'poster/';
  original.setAttribute('aria-label', service === 3 ? 'Openen op origineel formaat' : 'Poster openen voor download en afdruk');
  zoom.showModal();
}

picture.onclick = poster.onclick = enlarge;
zoom.querySelector('button').onclick = () => zoom.close();
zoom.onclick = event => { if (event.target === zoom) zoom.close(); };
zoom.addEventListener('close', () => zoomTrigger?.focus());
