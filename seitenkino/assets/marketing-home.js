import { graphs, translations } from './marketing-home-content.js';

const form = document.getElementById('kontaktformular');
const formFields = document.getElementById('anfrage-felder');
const status = document.getElementById('kontakt-status');
const widget = document.getElementById('kontakt-spampruefung');
const submit = form.querySelector('button[type="submit"]');
const draftButton = document.getElementById('entwurf-vorbereiten');
const preview = document.getElementById('mailentwurf');
const draft = document.getElementById('entwurf-inhalt');
const mailLink = document.getElementById('entwurf-oeffnen');
const copyDraft = document.getElementById('entwurf-kopieren');
const { name: person, email, nachricht, privacyAcknowledged: privacy, website } = form.elements;
const fieldErrors = new Map([
  [person, 'errorName'],
  [email, 'errorEmail'],
  [nachricht, 'errorMessage'],
  [privacy, 'errorPrivacy'],
]);

const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const routes = { de: '/', nl: '/nl/' };
const languages = [...document.querySelectorAll('[data-language]')];
const contactOnly = form.dataset?.contactOnly !== undefined;
const topicFields = Array.from(form.querySelectorAll?.('input[name="thema"]') || []);
const selectedTopics = () => topicFields.filter(field => field.checked).map(field => field.value);
// Only a service category leaves the page. Never forward a URL, query or fragment.
const originCategory = (() => {
  if (form.dataset?.contactSource === 'trade') return 'trade';
  const sources = new Map([
    ['/website-fuer-handwerker/', 'trade'], ['/nl/website-voor-vakbedrijven/', 'trade'],
    ['/webdesign/', 'webdesign'], ['/nl/webdesign/', 'webdesign'],
    ['/marketing/', 'marketing'], ['/nl/marketing/', 'marketing'],
    ['/werbung-inhalte/', 'advertising'], ['/nl/reclame-content/', 'advertising'],
  ]);
  if (document.referrer) {
    try {
      const previous = new URL(document.referrer);
      if (previous.origin === new URL(location.href).origin) return sources.get(previous.pathname) || 'home';
    } catch { /* No usable referral; the form itself is on the home page. */ }
  }
  return 'home';
})();
const meeting = document.getElementById('meeting-details');
const meetingWish = () => meeting?.open ? form.elements.meetingWish.value.trim() : '';
meeting?.addEventListener('toggle', () => {
  if (!preview.hidden) updateDraft();
});

const compact = document.getElementById('compact-menu');
if (compact) {
  const summary = compact.querySelector('summary');
  compact.addEventListener('keydown', event => {
    if (event.key === 'Escape' && compact.open) {
      event.preventDefault();
      compact.open = false;
      summary.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!compact.contains(event.target) || event.target.closest('a')) compact.open = false;
  });
  document.addEventListener('focusin', event => {
    if (!compact.contains(event.target)) compact.open = false;
  });
  window.matchMedia('(max-width:1000px)').addEventListener?.('change', () => { compact.open = false; });
}

const contactUrl = '/api/kontakt';
const contactEmail = 'Info@SeitenKino.de';
const responseTimeout = 12_000;
let locale = document.documentElement.lang;
let statusKey = '';
let sending = false;
let configuration;
let readyRequest;

const t = key => translations[locale][key];
function messageWithTopics() {
  const topics = [form.dataset?.contactTopic, ...selectedTopics()].filter(Boolean);
  return topics.length ? 'Interesse: ' + topics.join(', ') + '\n\n' + nachricht.value.trim() : nachricht.value.trim();
}

function setStatus(key = '', state = '') {
  statusKey = key;
  status.dataset.state = state;
  status.textContent = key ? t(key) : '';
}

function checkField(field) {
  const missing = field === privacy ? field.validity.valueMissing : !field.value.trim();
  if (missing) return fieldErrors.get(field);
  if (field === email && (field.validity.typeMismatch || !validEmail.test(field.value.trim()))) {
    return 'errorEmailFormat';
  }
  if (field !== privacy && field.value.length > field.maxLength) return 'errorLength';
  return '';
}

function showFieldError(field, key) {
  const error = document.getElementById(field.dataset.error);
  error.textContent = key ? t(key) : '';
  error.hidden = !key;
  if (key) {
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', error.id);
  } else {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }
}

function validate(includePrivacy) {
  let firstError;
  for (const field of fieldErrors.keys()) {
    if (field === privacy && !includePrivacy) continue;
    const key = checkField(field);
    showFieldError(field, key);
    if (key && !firstError) firstError = field;
  }
  if (firstError) firstError.focus();
  return !firstError;
}

function closeDraft() {
  preview.hidden = true;
  draftButton.setAttribute('aria-expanded', 'false');
  draft.value = '';
  mailLink.href = 'mailto:' + contactEmail;
}

function updateDraft() {
  const body = [t('mailGreeting'), '', messageWithTopics(),
    ...(meetingWish() ? ['', (locale === 'nl' ? 'Voorkeursmoment: ' : 'Terminwunsch: ') + meetingWish()] : []),
    '', person.value.trim(), email.value.trim()].join('\n');
  const subject = encodeURIComponent(t('mailSubject'));
  draft.value = body;
  mailLink.href = 'mailto:' + contactEmail + '?subject=' + subject + '&body=' + encodeURIComponent(body.replaceAll('\n', '\r\n'));
}

function setLanguage(next) {
  locale = next;
  document.documentElement.lang = next;
  for (const element of document.querySelectorAll('[data-i18n]')) element.textContent = t(element.dataset.i18n);
  for (const element of document.querySelectorAll('[data-i18n-html]')) element.innerHTML = t(element.dataset.i18nHtml);
  for (const attribute of ['aria-label', 'alt', 'content', 'href']) {
    const keyAttribute = 'data-i18n-' + attribute;
    for (const element of document.querySelectorAll('[' + keyAttribute + ']')) {
      element.setAttribute(attribute, t(element.getAttribute(keyAttribute)));
    }
  }
  for (const link of languages) {
    if (link.dataset.language === next) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.getElementById('home-structured-data').textContent = JSON.stringify(graphs[next]);
  for (const field of fieldErrors.keys()) {
    if (field.getAttribute('aria-invalid')) showFieldError(field, checkField(field));
  }
  if (!preview.hidden) updateDraft();
  if (sending) submit.textContent = t('sending');
  if (statusKey) setStatus(statusKey, status.dataset.state);
}

function changeLanguage(next, historyMethod) {
  const url = new URL(location.href);
  url.pathname = routes[next];
  url.searchParams.delete('lang');
  if (url.href !== location.href) history[historyMethod](null, '', url);
  if (next !== locale) setLanguage(next);
}

function applyLocation() {
  const url = new URL(location.href);
  const requested = url.searchParams.get('lang');
  const next = Object.hasOwn(routes, requested) ? requested : url.pathname.startsWith('/nl/') ? 'nl' : 'de';
  changeLanguage(next, 'replaceState');
}

async function requestContact(options) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), responseTimeout);
  try {
    const response = await fetch(contactUrl, { ...options, cache: 'no-store', signal: controller.signal });
    return { response, result: await response.json() };
  } finally {
    clearTimeout(timeout);
  }
}

function getConfiguration() {
  if (configuration) return Promise.resolve(configuration);
  if (!readyRequest) {
    readyRequest = requestContact()
      .then(({ response, result }) => {
        if (response.ok && result?.ready === true && typeof result.sitekey === 'string' && result.sitekey) {
          configuration = result;
        }
        return configuration;
      })
      .catch(() => undefined)
      .finally(() => { readyRequest = undefined; });
  }
  return readyRequest;
}

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = setTimeout(() => fail('securityTimeout'), responseTimeout);

    function fail(key) {
      clearTimeout(timeout);
      script.remove();
      window.seitenKinoTurnstileReady = () => {};
      reject(new Error(key));
    }

    window.seitenKinoTurnstileReady = () => {
      if (!window.turnstile) return fail('securityLoad');
      clearTimeout(timeout);
      resolve(window.turnstile);
    };
    script.async = true;
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=seitenKinoTurnstileReady';
    script.addEventListener('error', () => fail('securityLoad'), { once: true });
    document.head.append(script);
  });
}

async function verifyVisitor(sitekey) {
  const turnstile = await loadTurnstile();
  let widgetId;
  let timeout;
  try {
    return await new Promise((resolve, reject) => {
      const fail = () => {
        reject(new Error('securityFailed'));
        return true;
      };
      const tooSlow = () => reject(new Error('securityTimeout'));

      timeout = setTimeout(tooSlow, 120_000);
      widgetId = turnstile.render(widget, {
        sitekey,
        theme: 'dark',
        language: locale,
        size: 'compact',
        appearance: 'interaction-only',
        retry: 'never',
        'response-field': false,
        callback: token => token ? resolve(token) : fail(),
        'error-callback': fail,
        'expired-callback': fail,
        'timeout-callback': tooSlow,
        'unsupported-callback': fail,
        'before-interactive-callback': () => setStatus('securityPrompt'),
      });
    });
  } finally {
    clearTimeout(timeout);
    if (widgetId != null) turnstile.remove(widgetId);
  }
}

const snapshot = () => [person.value, email.value, nachricht.value, privacy.checked, website.value, meetingWish(), form.elements.meetingWish?.value, ...topicFields.map(field => field.checked)];

async function send(event) {
  event.preventDefault();
  if (sending) return;
  if (!validate(true)) return;

  const buttonHadFocus = document.activeElement === submit;
  let posting = false;
  sending = true;
  submit.disabled = true;
  draftButton.disabled = true;
  submit.textContent = t('sending');
  closeDraft();
  setStatus();

  try {
    const config = await getConfiguration();
    if (!config) {
      setStatus('unavailable', 'error');
      return;
    }

    setStatus('securityPending');
    const token = await verifyVisitor(config.sitekey);
    if (!validate(true)) {
      setStatus();
      return;
    }

    const sentValues = snapshot();
    const data = {
      name: person.value.trim(),
      email: email.value.trim(),
      nachricht: messageWithTopics(),
      website: website.value,
      privacyAcknowledged: privacy.checked,
      formVersion: 'marketing-home-v1',
      language: locale,
      source: originCategory,
      ...(meetingWish() ? { meetingWish: meetingWish() } : {}),
    };
    posting = true;
    setStatus('sending');
    const { response, result } = await requestContact({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...data, token }),
    });

    if (response.ok && result?.ok === true && !data.website.trim()) {
      const unchanged = snapshot().every((value, index) => value === sentValues[index]);
      if (unchanged) {
        form.reset();
        if (meeting) meeting.open = false;
        for (const field of fieldErrors.keys()) showFieldError(field, '');
      }
      setStatus(unchanged ? 'delivered' : 'deliveredWithEdits', 'success');
      return;
    }

    const responseErrors = {
      captcha: 'securityFailed',
      invalid: 'deliveryInvalid',
      privacy: 'errorPrivacy',
      'not-configured': 'unavailable',
      send: 'deliveryFailed',
      'send-unknown': 'deliveryUnknown',
    };
    const key = Object.hasOwn(responseErrors, result?.error) ? responseErrors[result.error] : 'deliveryUnknown';
    if (key === 'unavailable') configuration = undefined;
    if (key === 'errorPrivacy') showFieldError(privacy, key);
    setStatus(key, 'error');
  } catch (error) {
    const securityError = ['securityLoad', 'securityTimeout', 'securityFailed'].includes(error?.message)
      ? error.message
      : 'securityFailed';
    setStatus(posting ? 'deliveryUnknown' : securityError, 'error');
  } finally {
    sending = false;
    submit.disabled = false;
    draftButton.disabled = false;
    submit.textContent = t('send');
    if (buttonHadFocus && document.activeElement === document.body) submit.focus();
  }
}

if (!contactOnly) {
  for (const link of languages) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      changeLanguage(link.dataset.language, 'pushState');
    });
  }
  window.addEventListener('popstate', applyLocation);
  applyLocation();
}

for (const link of document.querySelectorAll('[data-confirm-language]')) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hasInput = [person, email, nachricht, form.elements.meetingWish].some(field => field?.value.trim())
      || privacy.checked || topicFields.some(field => field.checked !== field.defaultChecked);
    if (hasInput && !window.confirm('Wil je van taal wisselen? Je ingevulde gegevens gaan dan verloren.')) event.preventDefault();
  });
}

form.addEventListener('submit', send);
form.addEventListener('input', ({ target }) => {
  if ((target === form.elements.meetingWish || topicFields.includes(target)) && !preview.hidden) updateDraft();
  if (!fieldErrors.has(target)) return;
  if (target.getAttribute('aria-invalid') && !checkField(target)) showFieldError(target, '');
  if (!preview.hidden) {
    if (target !== privacy && checkField(target)) closeDraft();
    else updateDraft();
  }
});
draftButton.addEventListener('click', () => {
  if (!validate(false)) return;
  updateDraft();
  preview.hidden = false;
  draftButton.setAttribute('aria-expanded', 'true');
  preview.focus();
});
copyDraft?.addEventListener('click', async () => {
  const copyStatus = document.getElementById('entwurf-status');
  try {
    await navigator.clipboard.writeText(draft.value);
    copyStatus.textContent = 'Tekst gekopieerd.';
  } catch {
    draft.select();
    copyStatus.textContent = 'De tekst is geselecteerd. Je kunt deze nu kopiëren.';
  }
});

form.noValidate = true;
formFields.disabled = false;
document.getElementById('kontakt-alternative').hidden = true;
getConfiguration().then(config => {
  if (!config && !sending && !statusKey) setStatus('unavailable', 'error');
});
