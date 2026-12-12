const originCategory = (() => {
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
import {translations} from '/assets/marketing-home-content.js';
const form=document.querySelector('#anfrage'), direct=document.querySelector('#direct');
const widget=document.querySelector('#spam'), status=document.querySelector('#result');
const locale='de', contactUrl='/api/kontakt', responseTimeout=12000;
let configuration, readyRequest;
function setStatus(key){status.textContent=translations.de[key]}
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


direct.hidden=false;
direct.onclick=async()=>{
 if(!form.reportValidity()||direct.disabled)return;
 direct.disabled=true;
 let posting=false;
 try{
  setStatus('securityPending');
  const cfg=await getConfiguration();
  if(!cfg)return setStatus('unavailable');
  const token=await verifyVisitor(cfg.sitekey);
  if(!form.reportValidity()){status.textContent='';return}
  const data=new FormData(form), topics=data.getAll('thema').join(', ');
  const payload={token,language:'de',source:document.querySelector('#intro')?'trade':originCategory,meetingWish:document.querySelector('#meeting-details')?.open?data.get('meetingWish').trim():'',name:data.get('name').trim(),email:data.get('email').trim(),
   nachricht:(topics?'Interesse an '+topics+'\n\n':'')+data.get('nachricht').trim(),
   privacyAcknowledged:data.has('privacyAcknowledged'),website:data.get('website'),formVersion:'marketing-home-v1'};
  const values=()=>JSON.stringify([...new FormData(form)]);
  const sent=values();
  posting=true;
  setStatus('sending');
  const {response,result}=await requestContact({method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
  if(response.ok&&result?.ok===true&&!payload.website){
   if(sent!==values())return setStatus('deliveredWithEdits');
   form.reset();if(document.querySelector('#meeting-details'))document.querySelector('#meeting-details').open=false;
   if(document.querySelector('#entwurf').tagName==='DIV')document.querySelector('#entwurf').hidden=true;
   setStatus('delivered');
  }else setStatus(result?.error==='captcha'?'securityFailed':'deliveryUnknown');
 }catch{setStatus(posting?'deliveryUnknown':'securityFailed')}
 finally{direct.disabled=false}
};
