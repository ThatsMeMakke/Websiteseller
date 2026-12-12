const $ = s => document.querySelector(s);
const toggle = $('#toggle');
const menu = state => toggle.setAttribute('aria-expanded', String(state));
toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => { if (!toggle.contains(e.target)) menu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    menu(false);
    toggle.focus();
  }
});

if ($("#werk")) {
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const auto = () => !motion.matches && !navigator.connection?.saveData;
const hero = $('#werk'), play = $('.play');
if (matchMedia('(max-width:760px)').matches) {
  hero.dataset.src = '/start/mobil.mp4';
  hero.poster = '/start/mobil.webp';
}
const scene = $('#wandel'), bar = $('.bar'), range = $('input');
const [again, old, now] = bar.querySelectorAll('button');
function state(video, button, label) {
  function update() {
    button.textContent = video.paused ? '▶' : 'Ⅱ';
    button.setAttribute('aria-label', label + (video.paused ? ' abspielen' : ' anhalten'));
  }
  video.onplay = video.onpause = update;
  button.onclick = () => {
    if (video.dataset.src && !video.src) video.src = video.dataset.src;
    if (video === scene && scene.currentTime >= 105 / 24) scene.currentTime = 0;
    if (video.paused) video.play().catch(update);
    else video.pause();
  };
  update();
}
state(hero, play, 'Hintergrundfilm');
state(scene, again, 'Verwandlung');
play.hidden = bar.hidden = false;
let start = auto(), seen = false;
play.addEventListener('click', () => start = false);
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) hero.pause();
  else if (start && auto()) {
    hero.src = hero.dataset.src;
    hero.play().catch(() => {});
    start = false;
  }
}).observe(hero);
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) scene.pause();
  else if (!seen && auto()) {
    seen = true;
    scene.play().catch(() => {});
  }
}, {threshold:0.45}).observe(scene);
scene.ontimeupdate = () => { if (!scene.paused) range.value = Math.round(scene.currentTime*24); };
function seek(n) {
  seen = true;
  scene.pause();
  scene.currentTime = n / 24;
  range.value = n;
}
old.onclick = () => seek(0);
now.onclick = () => seek(105);
range.oninput = () => seek(+range.value);
motion.onchange = () => { if (motion.matches) { hero.pause(); scene.pause(); } };

}
const form = $('#anfrage');
if (form) {
  const panel = $('#entwurf');
  const draft = panel.querySelector('textarea');
  const message = form.elements.nachricht;
  const status = panel.querySelector('[role=status]');
  form.querySelector('[type=submit]').disabled = false;
  form.oninput = () => {
    panel.hidden = true;
    message.setCustomValidity(message.value.trim() ? '' : 'Schreib kurz, worum es geht.');
  };
  form.onsubmit = event => {
    event.preventDefault();
    const data = new FormData(form);
    const topics = data.getAll('thema').join(', ');
    draft.value = ['Hallo SeitenKino,', '', topics && 'Interesse an ' + topics,
      message.value.trim(), ...($('#meeting-details').open && data.get('meetingWish').trim() ? ['Terminwunsch: ' + data.get('meetingWish').trim()] : []), '', data.get('name').trim(), data.get('email').trim()]
      .filter((_, i) => i !== 2 || topics).join('\n');
    panel.querySelector('a').href = 'mailto:Info@SeitenKino.de?subject=Projektanfrage%20SeitenKino&body=' +
      encodeURIComponent(draft.value.replaceAll('\n', '\r\n'));
    status.textContent = '';
    panel.hidden = false;
    draft.focus();
    panel.scrollIntoView({block:'nearest'});
  };
  panel.querySelector('button').onclick = async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      status.textContent = 'Text kopiert.';
    } catch {
      draft.select();
      status.textContent = 'Der Text ist markiert. Du kannst ihn jetzt kopieren.';
    }
  };
}
