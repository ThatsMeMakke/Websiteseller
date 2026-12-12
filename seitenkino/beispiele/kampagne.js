const goals = document.querySelectorAll('.brief nav a');
const prompts = {
  projekt: 'Für welche Projekte möchtest du mehr Anfragen bekommen?',
  plakat: 'Wo sollen Menschen aus deiner Region auf deine offenen Stellen aufmerksam werden?',
  seite: 'Was lernen Azubis bei dir und wer begleitet sie in den ersten Wochen?',
  film: 'Welche Fachkräfte fehlen dir und was macht die Arbeit in deinem Team besonders?'
};

function selectGoal(link) {
  const key = link.hash.slice(1);
  goals.forEach(item => {
    item.setAttribute('aria-current', String(item === link));
    document.querySelector(item.hash).hidden = item !== link;
  });
  document.querySelector('#question').textContent = prompts[key];
  document.querySelector('#email').href = 'mailto:Info@SeitenKino.de?subject=' +
    encodeURIComponent(document.title.split(' · ')[0] + ' – ' + link.textContent);
}

goals.forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  selectGoal(link);
  history.replaceState(null, '', link.hash);
  if (matchMedia('(max-width: 800px)').matches) {
    document.querySelector(link.hash + ' a').focus({ preventScroll: true });
    document.querySelector(link.hash).scrollIntoView({ block: 'nearest' });
  }
}));
selectGoal([...goals].find(link => link.hash === location.hash) || goals[0]);

const dialog = document.querySelector('dialog');
const movie = dialog.querySelector('video');
const full = dialog.querySelector('a');
const image = full.querySelector('img');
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
  dialog.showModal();
  if (!movie.hidden) movie.play().catch(() => { /* Player controls remain available. */ });
}));
dialog.querySelector('button').onclick = () => dialog.close();
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
dialog.onclose = () => {
  movie.pause();
  movie.removeAttribute('src');
  movie.load();
};
