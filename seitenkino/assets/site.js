(() => {
  'use strict';

  const contactUrl = '/api/kontakt';
  const contactEmail = 'Info@SeitenKino.de';
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const deliveryUnconfirmed = 'Der Versand konnte nicht bestätigt werden. Prüfe bitte vor einem erneuten Versand, ob deine Nachricht angekommen ist.';

  function initMenu() {
    const button = document.querySelector('.menu-toggle');
    const navigation = document.querySelector('.main-nav');
    if (!button || !navigation) return;

    const isOpen = () => button.getAttribute('aria-expanded') === 'true';
    function setOpen(open) {
      button.setAttribute('aria-expanded', String(open));
      navigation.classList.toggle('is-open', open);
    }

    button.addEventListener('click', () => setOpen(!isOpen()));
    navigation.addEventListener('click', event => {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !isOpen()) return;
      setOpen(false);
      button.focus();
    });
    button.hidden = false;
  }

  function initExamples() {
    for (const explorer of document.querySelectorAll('.example-explorer')) {
      const buttons = [...explorer.querySelectorAll('[data-example]')];
      const panels = [...explorer.querySelectorAll('[data-panel]')];
      const controls = explorer.querySelector('.example-controls');
      if (!buttons.length || !panels.length || !controls) continue;

      function select(button) {
        for (const choice of buttons) {
          choice.setAttribute('aria-pressed', String(choice === button));
        }
        for (const panel of panels) panel.hidden = panel.dataset.panel !== button.dataset.example;
      }

      for (const button of buttons) button.addEventListener('click', () => select(button));
      select(buttons.find(button => button.getAttribute('aria-pressed') === 'true') || buttons[0]);
      controls.hidden = false;
    }
  }

  async function requestContact(options) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(contactUrl, { ...options, cache: 'no-store', signal: controller.signal });
      return { response, result: await response.json() };
    } finally {
      clearTimeout(timeout);
    }
  }

  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      function fail() {
        clearTimeout(timeout);
        script.remove();
        window.seitenKinoTurnstileReady = () => {};
        reject(new Error('Turnstile could not load'));
      }

      const timeout = setTimeout(fail, 12000);
      window.seitenKinoTurnstileReady = () => {
        if (!window.turnstile) return fail();
        clearTimeout(timeout);
        resolve(window.turnstile);
      };
      script.async = true;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=seitenKinoTurnstileReady';
      script.addEventListener('error', fail, { once: true });
      document.head.append(script);
    });
  }

  async function verifyVisitor(container, sitekey, askVisitor) {
    const turnstile = await loadTurnstile();
    let widget;
    let timeout;

    try {
      return await new Promise((resolve, reject) => {
        function fail() {
          reject(new Error('Turnstile verification failed'));
          return true;
        }

        timeout = setTimeout(fail, 120000);
        widget = turnstile.render(container, {
          sitekey,
          theme: 'dark',
          language: 'de',
          size: 'compact',
          appearance: 'interaction-only',
          retry: 'never',
          'response-field': false,
          callback: resolve,
          'error-callback': fail,
          'expired-callback': fail,
          'timeout-callback': fail,
          'unsupported-callback': fail,
          'before-interactive-callback': askVisitor,
        });
      });
    } finally {
      clearTimeout(timeout);
      if (widget != null) turnstile.remove(widget);
    }
  }

  function initContact() {
    const form = document.querySelector('.contact-form');
    if (!form) return;

    const { person, business, email, phone, topic, idea, website } = form.elements;
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector('.form-status');
    const widget = form.querySelector('.turnstile-widget, [data-turnstile]');
    const preview = form.querySelector('.draft-preview');
    const draft = form.querySelector('.draft-text');
    const draftMail = form.querySelector('.draft-mail');
    const draftButton = form.querySelector('.draft-fallback');
    const copyButton = form.querySelector('.copy-draft');
    const copyStatus = form.querySelector('.copy-status');
    if (!person || !business || !email || !phone || !topic || !idea || !website || !button ||
        !status || !widget || !preview || !draft || !draftMail || !copyButton || !copyStatus) return;

    const buttonLabel = button.textContent;
    let sending = false;
    let edits = 0;
    let contactTopicChosen = topic.value !== topic.options[0]?.value;

    function setStatus(message, state = '') {
      status.textContent = message;
      status.dataset.state = state;
    }

    function clearFeedback() {
      edits++;
      preview.hidden = true;
      copyStatus.textContent = '';
      for (const field of [person, email, idea]) {
        field.setCustomValidity('');
        field.removeAttribute('aria-invalid');
      }
      if (!sending) setStatus('');
    }

    function readContact() {
      const description = idea.value.trim();
      return {
        description,
        data: {
          name: person.value.trim(), firma: business.value.trim(), email: email.value.trim(),
          tel: phone.value.trim(), nachricht: `Thema: ${topic.value}\n\n${description}`, website: website.value,
        },
      };
    }

    function selectTopic(value) {
      const option = [...topic.options].find(item => item.value === value);
      if (!option) return false;
      topic.value = option.value;
      return true;
    }

    function transferStarter(description, suggestedTopic) {
      const existing = idea.value.trim();
      const alreadyAdded = `\n\n${existing}\n\n`.includes(`\n\n${description}\n\n`);
      if (!alreadyAdded) {
        const combined = existing ? `${idea.value.trimEnd()}\n\n${description}` : description;
        if (idea.maxLength > 0 && combined.length > idea.maxLength) {
          return `Zusammen sind beide Texte länger als ${idea.maxLength} Zeichen. Beide Texte bleiben erhalten. Bitte kürze einen davon.`;
        }
        idea.value = combined;
      }

      const keepTopic = suggestedTopic && contactTopicChosen && topic.value !== suggestedTopic;
      if (!contactTopicChosen) selectTopic(suggestedTopic);
      clearFeedback();
      const message = alreadyAdded ? 'Dein Text steht bereits im Kontaktformular.'
        : existing ? 'Dein Text wurde im Kontaktformular ergänzt.'
        : 'Dein Text wurde ins Kontaktformular übernommen.';
      setStatus(keepTopic ? `${message} Dein gewähltes Thema bleibt erhalten.` : message);

      const section = document.getElementById('kontakt') || form;
      const next = !person.value.trim() ? person
        : !validEmail.test(email.value.trim()) ? email
        : button.disabled ? status : button;
      section.scrollIntoView();
      next.focus({ preventScroll: true });
      return '';
    }

    function offerDraft(message, data, state = 'error') {
      const lines = [
        'Hallo SeitenKino,', '', data.nachricht, '',
      ];
      if (data.name) lines.push(`Name: ${data.name}`);
      if (data.email) lines.push(`E-Mail: ${data.email}`);
      if (data.firma) lines.push(`Betrieb: ${data.firma}`);
      if (data.tel) lines.push(`Telefon: ${data.tel}`);
      draft.value = lines.join('\n');
      draftMail.href = `mailto:${contactEmail}?subject=${encodeURIComponent('SeitenKino-Anfrage')}&body=${encodeURIComponent(draft.value)}`;
      preview.hidden = false;
      setStatus(message, state);
    }

    async function send(event) {
      event.preventDefault();
      if (sending) return;
      const { data, description } = readContact();
      const emailIsValid = validEmail.test(data.email);
      if (!data.name || !emailIsValid || !description) {
        const [field, message] = !data.name ? [person, 'Bitte gib deinen Namen ein.']
          : !emailIsValid ? [email, 'Bitte gib eine vollständige E-Mail-Adresse ein.']
          : [idea, 'Beschreib kurz, was du verbessern möchtest.'];
        field.setAttribute('aria-invalid', 'true');
        field.setCustomValidity(message);
        setStatus(message, 'error');
        field.reportValidity();
        return;
      }

      const submittedAt = edits;
      const buttonHadFocus = document.activeElement === button;
      let posting = false;
      sending = true;
      button.disabled = true;
      if (draftButton) draftButton.disabled = true;
      button.textContent = 'Wird gesendet …';
      preview.hidden = true;
      copyStatus.textContent = '';
      setStatus('');

      try {
        const { response, result: config } = await requestContact();
        if (!response.ok || config?.ready !== true || !config.sitekey) {
          offerDraft('Der Direktversand ist gerade nicht verfügbar. Du kannst den E-Mail-Entwurf selbst senden.', data);
          return;
        }

        const token = await verifyVisitor(widget, config.sitekey, () => {
          setStatus('Bitte schließe die Spam-Prüfung ab.');
        });
        if (!token) throw new Error('Empty Turnstile response');

        posting = true;
        const delivery = await requestContact({
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...data, token }),
        });

        if (delivery.response.ok && delivery.result?.ok === true && !data.website.trim()) {
          if (edits === submittedAt) {
            form.reset();
            setStatus('Danke, deine Nachricht wurde gesendet.', 'success');
          } else {
            setStatus('Deine Nachricht wurde gesendet. Deine neueren Änderungen stehen noch im Formular.', 'success');
          }
        } else if (delivery.result?.error === 'captcha') {
          offerDraft('Die Spam-Prüfung war nicht erfolgreich. Versuche es erneut oder nutze den E-Mail-Entwurf.', data);
        } else if (delivery.result?.error === 'invalid') {
          setStatus('Bitte überprüfe deinen Namen und deine E-Mail-Adresse und versuche es erneut.', 'error');
        } else {
          offerDraft(deliveryUnconfirmed, data);
        }
      } catch {
        const message = posting
          ? deliveryUnconfirmed
          : 'Der Direktversand konnte nicht gestartet werden. Versuche es erneut oder nutze den E-Mail-Entwurf.';
        offerDraft(message, data);
      } finally {
        sending = false;
        button.disabled = false;
        if (draftButton) draftButton.disabled = false;
        button.textContent = buttonLabel;
        if (buttonHadFocus && document.activeElement === document.body) button.focus({ preventScroll: true });
      }
    }

    form.addEventListener('input', clearFeedback);
    form.addEventListener('submit', send);
    form.addEventListener('reset', () => { contactTopicChosen = false; });
    topic.addEventListener('change', () => { contactTopicChosen = true; });
    button.disabled = false;

    if (draftButton) {
      draftButton.addEventListener('click', () => {
        if (sending) return;
        const { data } = readContact();
        offerDraft('Öffne den Entwurf in deinem E-Mail-Programm und sende ihn dort ab.', data, '');
        draft.focus();
      });
      draftButton.hidden = false;
    }

    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(draft.value);
        copyStatus.textContent = 'E-Mail-Entwurf kopiert.';
      } catch {
        draft.focus();
        draft.select();
        copyStatus.textContent = 'Der Text ist markiert. Du kannst ihn jetzt selbst kopieren.';
      }
    });

    for (const link of document.querySelectorAll('[data-topic]')) {
      link.addEventListener('click', () => {
        if (selectTopic(link.dataset.topic)) contactTopicChosen = true;
        if (link.dataset.idea && !idea.value.trim()) idea.value = link.dataset.idea;
        clearFeedback();
        requestAnimationFrame(() => idea.focus({ preventScroll: true }));
      });
    }

    initStarter(transferStarter);
  }

  function initStarter(transfer) {
    const starter = document.querySelector('.starter-form');
    const field = starter?.querySelector('.starter-text');
    const submit = starter?.querySelector('button[type="submit"]');
    if (!field || !submit) return;

    const choices = [...document.querySelectorAll('.starter-choice')];
    const status = starter.querySelector('.starter-status');
    let insertedSuggestion = '';
    for (const choice of choices) {
      choice.addEventListener('click', () => {
        const useSuggestion = !field.value.trim() || field.value === insertedSuggestion;
        if (useSuggestion) {
          field.value = choice.dataset.starter;
          insertedSuggestion = field.value;
        }
        field.setCustomValidity('');
        for (const item of choices) item.setAttribute('aria-pressed', String(item === choice));
        if (status) {
          const hint = useSuggestion ? 'Du kannst den Vorschlag anpassen.' : 'Dein Text bleibt erhalten.';
          status.textContent = `„${choice.dataset.starterTopic}“ ausgewählt. ${hint}`;
        }
      });
    }
    field.addEventListener('input', () => field.setCustomValidity(''));
    starter.addEventListener('submit', event => {
      event.preventDefault();
      const description = field.value.trim();
      if (!description) {
        field.setCustomValidity('Beschreib kurz, was du verbessern möchtest.');
        field.reportValidity();
        return;
      }
      const selected = choices.find(choice => choice.getAttribute('aria-pressed') === 'true');
      const error = transfer(description, selected?.dataset.starterTopic);
      if (status) status.textContent = error || 'Dein Text steht im Kontaktformular.';
    });
    submit.disabled = false;
  }

  initMenu();
  initExamples();
  initContact();
  document.documentElement.classList.add('js');
})();
