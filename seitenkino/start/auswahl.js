(() => {
  const find = selector => document.querySelector(selector);
  const items = [...document.querySelectorAll('#leistungen details')];
  const trades = [...document.querySelectorAll('[data-trade]')];
  const stage = find('#stage'), desktop = stage.parentElement;
  const mobile = matchMedia('(max-width:760px)');
  const film = find('#spot'), picture = find('#enlarge'), poster = find('#poster');
  const dialog = find('#zoom');
  let active = 0, choice = trades[0];

  function place() {
    const target = mobile.matches ? items[active] : desktop;
    if (stage.parentElement !== target) target.append(stage);
  }
  function show() {
    film.pause();
    film.removeAttribute('src');
    film.load();
    const website = active === 0;
    find('figure').hidden = !website;
    find('#campaign').hidden = website;
    if (website) return;
    find('#wandel').pause();
    if (window.skShow(choice,active))return;
    const name = choice.textContent;
    const project = '/beispiele/' + choice.dataset.trade + '/';
    const base = project + 'assets/';
    find('#example').href = project;
    const video = active === 1;
    film.hidden = poster.hidden = !video;
    picture.hidden = video;
    if (video) {
      film.setAttribute('aria-label', 'Werbefilm ' + name);
      film.poster = base + 'film-klein.webp';
      film.src = base + (choice === trades[0] ? 'metallbau.mp4' : 'spot.mp4');
      film.play().catch(() => { /* Die Videosteuerung bleibt verfügbar. */ });
    } else {
      const job = active === 3;
      const label = job ? 'Bewerbungsseite' : 'Werbemotiv';
      picture.querySelector('img').src = base + (job ? 'seite.webp' : 'plakat-klein.webp');
      picture.querySelector('img').alt = label + ' für ' + name;
      picture.querySelector('span').textContent = label + ' vergrößern ↗';
    }
  }
  items.forEach((item, index) => {
    const summary = item.querySelector('summary');
    summary.onclick = event => {
      event.preventDefault();
      active = index;
      items.forEach(other => other.open = other === item);
      place();
      show();
      if (mobile.matches) summary.scrollIntoView({block:'start'});
      else stage.scrollIntoView({block:'nearest'});
    };
  });
  place();
  mobile.addEventListener('change', place);
  trades.forEach(button => button.onclick = () => {
    choice = button;
    trades.forEach(other => other.setAttribute('aria-pressed', String(other === choice)));
    show();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) film.pause();
  }).observe(stage);
  picture.onclick = poster.onclick = () => {
    film.pause();
    if(window.skZoom(choice,active))return;
    const url = '/beispiele/' + choice.dataset.trade + '/assets/' + (active === 3 ? 'seite' : 'plakat') + '.webp';
    dialog.querySelector('a').href = dialog.querySelector('img').src = url;
    dialog.querySelector('img').alt = (active === 3 ? 'Bewerbungsseite ' : 'Plakat ') + choice.textContent;
    dialog.showModal();
  };
  dialog.onclick = e => { if (e.target === dialog || e.target.closest('button')) dialog.close(); };

  const invite = find('#invite');
  const dismissedKey = 'sk-invite-dismissed';
  const rootStyle = document.documentElement.style;
  const noticeSize = new ResizeObserver(() => {
    rootStyle.setProperty('--invite-height', `${invite.offsetHeight}px`);
  });
  const close = () => {
    invite.hidden = true;
    noticeSize.disconnect();
    rootStyle.removeProperty('--invite-height');
    try { sessionStorage.setItem(dismissedKey, '1'); } catch { /* Schließen funktioniert auch ohne Sitzungsspeicher. */ }
  };
  const dismiss = () => {
    const hadFocus = invite.contains(document.activeElement);
    close();
    if (hadFocus) find('main').focus({preventScroll:true});
  };
  invite.querySelector('button').onclick = dismiss;
  invite.querySelector('a').onclick = () => {
    const pilot = find('#pilot');
    pilot.checked = true;
    pilot.dispatchEvent(new Event('input', {bubbles:true}));
    close();
    requestAnimationFrame(() => find('#anfrage [name=name]').focus({preventScroll:true}));
  };
  invite.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss();
  });
  if (location.hash) return;
  try { if (sessionStorage.getItem(dismissedKey)) return; } catch { /* Ohne Sitzungsspeicher erneut anzeigen. */ }
  invite.hidden = false;
  noticeSize.observe(invite);
})();
