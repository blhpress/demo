(() => {
  'use strict';
  const L = window.LH;
  const esc = val => L.esc(String(val ?? ''));
  const icon = (name, size = 19) => L.icon(name, size);
  const count = val => Array.from(val.trim()).length;
  const published = (db, code) => L.buyerMachines(db).find(m => m.published && m.code === code);
  const labels = {
    quote: 'Request a Quote', waitlist: 'Join Waitlist', parts: 'Spare Parts Inquiry',
    find: 'Find a Machine', general: 'General Inquiry', similar: 'Find a Similar Machine',
    service: 'Service Inquiry'
  };
  const prompts = {
    quote: 'Which details would you like us to confirm?',
    waitlist: 'Tell us when you need this machine. A waitlist request does not reserve it.',
    parts: 'Include the quantity and any markings on the part.',
    find: 'Describe the machine you need, including any preferred features.',
    similar: 'The reference machine is sold. Describe what you need in a replacement.',
    service: 'Tell us what you need and where the machine is located.',
    general: 'Leave your question and a way to reach you.'
  };
  const quickRequests = [
    ['Price','Please quote your asking price.'],
    ['Running video','Could you share a video of the machine running?'],
    ['Inspection','Could we arrange an inspection?']
  ];
  const intentFor = {preview:'quote', available:'quote', reserved:'waitlist', sold:'similar'};
  const fields = ['name', 'email', 'country', 'company', 'whatsapp', 'partModel', 'partNumber', 'message'];
  const empty = () => Object.fromEntries(fields.map(f => [f, '']));
  const requiredMark = '<i class="iq-required" aria-hidden="true">*</i> <small>Required</small>';
  const privacyLink = () => '<a href="#/privacy" target="_blank" rel="noopener">Privacy Notice ' + icon('external-link',14) + '</a>';
  let pending, transfer;

  function page(title, body) {
    return `<div class="wrap iq-page">${L.crumb([['Home','/'],[title]])}${body}</div>`;
  }
  function channel(sym, title, value, href) {
    if (!value || !value.trim()) return '';
    return `<div class="iq-channel">${icon(sym,23)}<span><b>${title}</b>${href
      ? `<a href="${esc(href)}" ${href.startsWith('https:') ? 'target="_blank" rel="noopener"' : ''}>${esc(value)}</a>`
      : esc(value)}</span></div>`;
  }
  function requestPage(title, family, info, ctx) {
    pending = ctx;
    return page(title, `<div class="iq-split">
      <aside class="iq-info iq-${family}-info">${info}</aside>
      <section class="iq-shell" id="iq-shell" aria-label="${esc(labels[ctx.intent])}">${markup(ctx)}</section>
    </div>`);
  }
  L.parts = () => {
    const ctx = {intent:'parts', version:L.db.site.privacyVersion};
    return requestPage('Spare Parts','part',`
      <div><h1>Spare Parts</h1>
      <p>${esc(L.db.site.partsIntro || 'Ask about parts for offset presses and postpress equipment. We check compatibility against the machine details you provide.')}</p>
      <div class="iq-figure"><h2>Example request</h2>
        <p>“I need two feeder suction cups for a Heidelberg Speedmaster SM 74, built in 2005. Can you confirm the correct size?”</p>
      </div></div>
      <img class="iq-photo" src="assets/parts.webp" alt="Printing machinery components" width="740" height="390">
    `,ctx);
  };
  L.contact = () => {
    const s = L.db.site, p = L.params;
    const service = L.db.services.find(v => v.enabled && v.title === p.get('service'));
    const m = p.get('intent') === 'similar' && published(L.db, p.get('code'));
    const ref = m && m.status === 'sold' ? m : null;
    const intent = ref ? 'similar' : service ? 'service' : p.get('intent') === 'general' ? 'general' : 'find';
    const start = service ? 'I would like to ask about ' + service.title + '.'
      : ref ? 'I am looking for a machine similar to the ' + ref.brand + ' ' + ref.model + '.'
      : intent === 'find' ? p.get('need') || '' : '';
    const ctx = {intent, machine:ref, service:service?.title, start, version:s.privacyVersion};
    // Data stays in memory when a buyer explicitly changes a stale request.
    if (transfer && transfer.intent === intent) {
      ctx.values = transfer.values;
      if (transfer.version === ctx.version) ctx.consentAt = transfer.consentAt;
      ctx.focus = true;
    }
    transfer = null;
    const phone = (s.phone || '').replace(/[^+0-9]/g,'');
    const wa = (s.whatsapp || '').replace(/\D/g,'');
    return requestPage('Contact Us','contact',`
      <h1>Contact Us</h1><p>${esc(s.company)}</p>
      <div class="iq-channels">
        ${channel('mail','Email',s.email,'mailto:' + s.email)}
        ${channel('phone','Phone',s.phone,'tel:' + phone)}
        ${channel('brand-whatsapp','WhatsApp',s.whatsapp,'https://wa.me/' + wa)}
        ${channel('map-pin','Address',s.address)}
      </div>
      <a href="#/parts" class="iq-textlink">Ask about spare parts ${icon('arrow-right')}</a>
    `,ctx);
  };
  L.privacy = () => {
    const s = L.db.site;
    const body = (s.privacy || '').trim().split(/\r?\n\s*\r?\n/).filter(Boolean)
      .map(t => {
        const [first, ...rest] = t.split(/\r?\n/);
        return rest.length && first.length < 80
          ? `<h2>${esc(first)}</h2><p>${esc(rest.join('\n'))}</p>` : `<p>${esc(t)}</p>`;
      }).join('');
    return page('Privacy Notice', `<article class="iq-privacy">
      <h1>Privacy Notice</h1>
      <div class="iq-date"><span>Version ${esc(s.privacyVersion)}</span><span>Effective ${esc(s.privacyDate)}</span></div>
      <p>${esc(s.company)}</p>
      ${body}
      <a class="iq-textlink" href="mailto:${esc(s.email)}">${icon('mail')} ${esc(s.email)}</a>
    </article>`);
  };

  function markup(ctx) {
    const v = ctx.values || {...empty(), message:ctx.start || ''};
    const intent = ctx.intent, m = ctx.machine;
    const parts = intent === 'parts', plain = ['find','general'].includes(intent);
    const err = name => `<span class="iq-error" id="iq-${name}-err"></span>`;
    function input(key, label, type='text', autocomplete='off', required=false, full=false) {
      const country = key === 'country';
      return `<div class="iq-field${full ? ' iq-wide' : ''}">
        <label for="iq-${key}">${label} ${required ? requiredMark : '<small>Optional</small>'}</label>
        ${country ? '<div class="iq-combo">' : ''}
        <input id="iq-${key}" name="${key}" type="${type}" value="${esc(v[key])}" autocomplete="${autocomplete}"
          aria-describedby="iq-${key}-err" ${required ? 'required' : ''}
          ${country ? 'role="combobox" aria-autocomplete="list" aria-controls="iq-countries" aria-expanded="false" placeholder="Search countries or regions"' : ''}
          ${key === 'whatsapp' ? 'placeholder="+44 7700 900123"' : ''}>
        ${country ? icon('chevron-down') + '<div class="iq-choices" role="listbox" id="iq-countries" aria-label="Countries or regions" hidden></div></div>' : ''}
        ${err(key)}</div>`;
    }
    return `${plain ? `<div class="iq-switch" role="group" aria-label="Request type">${['find','general'].map(k =>
      `<button type="button" data-iq-mode="${k}" aria-pressed="${k === intent}">${labels[k]}</button>`).join('')}</div>` : ''}
      <h2>${plain ? (intent==='find' ? 'What are you looking for?' : 'How can we help?') : labels[intent]}</h2>
      ${m ? `<p class="iq-intro"><strong>${esc(m.title)}</strong> ${m.status==='preview' ? '· '+esc(m.year) : '· '+(intent==='similar'?'Reference':'Ref.')+' '+esc(m.code)}</p>` : ''}
      ${ctx.service ? `<p class="iq-intro"><strong>${esc(ctx.service)}</strong></p>` : ''}
      <p class="iq-intro">${prompts[intent]}</p>
      <form class="iq-form" novalidate aria-label="${labels[intent]}" method="post">
        ${input('name','Name','text','name',true)}
        ${input('email','Email','email','email',true)}
        ${input('country','Country or Region','text','off',true)}
        ${input('company','Company','text','organization')}
        ${input('whatsapp','WhatsApp','tel','tel',false,true)}
        ${parts ? input('partModel','Machine Brand or Model','text','off',true) + input('partNumber','Part Number') : ''}
        <div class="iq-field iq-wide">
          <label for="iq-message">Your Requirements ${requiredMark}</label>
          ${intent==='quote' ? `<div class="iq-quick" role="group" aria-label="Add or remove requests">
            ${quickRequests.map(([label],index)=>`<button type="button" data-request="${index}" aria-pressed="false" aria-controls="iq-message">${label}</button>`).join('')}
          </div>` : ''}
          <textarea id="iq-message" name="message" required rows="4" aria-describedby="iq-message-err iq-count"
          placeholder="${parts ? 'Part description, quantity and machine year' : intent === 'find' ? 'Brand, model, sheet size and any other requirements' : 'Enter your requirements here'}">${esc(v.message)}</textarea>
          <output class="iq-remaining" id="iq-count" aria-live="off"></output>${err('message')}
        </div>
        <div class="iq-wide">
          <label class="iq-check"><input type="checkbox" name="consent" required ${ctx.consentAt ? 'checked' : ''} aria-describedby="iq-consent-err">
          <span>I agree to the use of my information as described in the ${privacyLink()}. ${requiredMark}</span></label>
          ${err('consent')}
        </div>
        <div class="iq-alert iq-wide" role="alert" tabindex="-1"></div>
        <div class="iq-actions iq-wide">
          <button class="btn" type="submit">${['quote','waitlist'].includes(intent) ? labels[intent] : 'Send Request'} ${icon('arrow-right')}</button>
          <span class="iq-note">${icon('info-circle',17)} Demo only. Use sample details. Nothing is sent.</span>
        </div>
      </form>`;
  }

  function countryPicker(form) {
    const field = form.elements.country, list = form.querySelector('.iq-choices');
    let shown = [], cursor = -1;
    const close = () => {
      list.hidden = true;
      cursor = -1;
      field.setAttribute('aria-expanded','false');
      field.removeAttribute('aria-activedescendant');
    };
    function highlight(i) {
      if (!shown.length) return;
      if (cursor >= 0) list.children[cursor].setAttribute('aria-selected','false');
      cursor = (i + shown.length) % shown.length;
      const el = list.children[cursor];
      el.setAttribute('aria-selected','true');
      field.setAttribute('aria-activedescendant',el.id);
      el.scrollIntoView({block:'nearest'});
    }
    function display() {
      const val = field.value.trim().toLowerCase();
      shown = L.countries.filter(c => c.toLowerCase().includes(val)).sort((a,b) =>
        Number(b.toLowerCase().startsWith(val)) - Number(a.toLowerCase().startsWith(val)));
      list.innerHTML = shown.map((c,i) => `<div id="iq-choice-${i}" role="option" aria-selected="false" data-pos="${i}">${esc(c)}</div>`).join('')
        || '<div role="status">No matches. Try a different spelling.</div>';
      list.hidden = false;
      list.scrollTop = 0;
      cursor = -1;
      field.removeAttribute('aria-activedescendant');
      field.setAttribute('aria-expanded','true');
    }
    function pick(i) {
      if (shown[i]) {
        field.value = shown[i];
        field.dispatchEvent(new Event('change',{bubbles:true}));
      }
      close();
    }
    field.addEventListener('focus',display);
    field.addEventListener('click',() => { if (list.hidden) display(); });
    field.addEventListener('input',display);
    field.addEventListener('blur',close);
    list.addEventListener('mousedown',e => e.preventDefault());
    list.addEventListener('click',e => { if (e.target.dataset.pos != null) pick(+e.target.dataset.pos); });
    field.addEventListener('keydown',e => {
      if (['ArrowDown','ArrowUp'].includes(e.key)) {
        e.preventDefault();
        if (list.hidden) display();
        highlight(e.key === 'ArrowDown' ? cursor+1 : cursor < 0 ? shown.length-1 : cursor-1);
      } else if (!list.hidden && e.key === 'Enter') {
        e.preventDefault(); pick(Math.max(cursor,0));
      } else if (e.key === 'Escape') close();
      else if (e.key === 'Tab' && cursor >= 0) pick(cursor);
    });
  }

  function collect(form) {
    const values = empty();
    fields.forEach(key => { values[key] = form.elements.namedItem(key)?.value.trim() || ''; });
    values.whatsapp = values.whatsapp.replace(/[\s-]/g,'');
    values.country = L.countries.find(c => c.toLowerCase() === values.country.toLowerCase()) || values.country;
    return values;
  }

  function validate(form, v) {
    let first = null;
    function flag(key, condition, error) {
      const field = form.elements.namedItem(key);
      if (!field) return;
      form.querySelector('#iq-' + key + '-err').textContent = condition ? error : '';
      field.setAttribute('aria-invalid',String(Boolean(condition)));
      if (condition && !first) first = field;
    }
    flag('name',!v.name || count(v.name)>80,'Enter your name using 1 to 80 characters.');
    const mail = /^[^\s@,;:<>"]+@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z0-9]{2,63}$/;
    flag('email',!mail.test(v.email) || count(v.email)>254 || /(^\.|\.\.|\.@)/.test(v.email),'Enter one valid email address with up to 254 characters.');
    flag('country',!L.countries.includes(v.country),'Choose a country or region from the list.');
    flag('company',count(v.company)>120,'Use up to 120 characters.');
    flag('whatsapp',v.whatsapp && !/^\+\d{8,15}$/.test(v.whatsapp),'Use + followed by 8 to 15 digits, including your country code.');
    flag('partModel',!v.partModel || count(v.partModel)>120,'Enter a machine brand or model using 1 to 120 characters.');
    flag('partNumber',count(v.partNumber)>80,'Use up to 80 characters.');
    flag('message',!v.message || count(v.message)>2000,'Describe your requirements using 1 to 2,000 characters.');
    flag('consent',!form.elements.consent.checked,'Read the Privacy Notice and check the box to continue.');
    if (first) {
      first.focus();
      first.scrollIntoView({block:'center'});
    }
    return !first;
  }

  function randomCode(length) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from(crypto.getRandomValues(new Uint8Array(length)), b => chars[b%36]).join('');
  }

  // One local write stores the original request, notification state and retry key.
  function commit(ctx, values, token, retry) {
    const db = L.read();
    const now = Date.now();
    const timestamp = new Date(now).toISOString();
    const existing = db.inquiries.find(q => q.requestKey === token && now - Date.parse(q.createdAt) < 86400000);
    if (existing) {
      const same = fields.every(f => existing[f] === values[f]) && existing.intent === ctx.intent &&
        existing.code === (ctx.machine?.code || '') && existing.privacyVersion === ctx.version;
      return same ? {id:existing.id} : {problem:'changed'};
    }
    const m = ctx.machine && published(db,ctx.machine.code);
    if (ctx.machine && (!m || m.id !== ctx.machine.id || intentFor[m.status] !== ctx.intent)) {
      return {problem:'stock', next:m && m.id === ctx.machine.id ? m : null};
    }
    if (db.site.privacyVersion !== ctx.version) return {problem:'privacy', version:db.site.privacyVersion};
    const recent = db.inquiries.filter(q => q.requestKey && now - Date.parse(q.createdAt) < 600000)
      .map(q => Date.parse(q.createdAt)).sort((a,b) => b-a);
    if (recent.length >= 5) return {problem:'rate', until:recent[4]+600000};
    if (db.demo.writeFail && !retry) return {problem:'save'};
    if (retry) db.demo.writeFail = false;
    let id;
    do { id = 'LH-' + L.today().replace(/-/g,'') + '-' + randomCode(8); }
    while (db.inquiries.some(q => q.id === id));
    const type = ['quote','waitlist'].includes(ctx.intent) ? 'machine' : ctx.intent === 'parts' ? 'parts' : 'find';
    db.inquiries.unshift({
      id,type,intent:ctx.intent,code:m?.code || '',
      snapshot:m ? {id:m.id,code:m.code,brand:m.brand,model:m.model,status:m.status} : null,
      ...values,service:ctx.service || '',consentAt:ctx.consentAt || timestamp,privacyVersion:ctx.version,
      createdAt:timestamp,owner:'',stage:'new',notice:db.demo.notifyFail ? 'failed' : 'sent',
      history:[],requestKey:token
    });
    db.inquiries.forEach(q => {
      if (q.requestKey && now - Date.parse(q.createdAt) >= 86400000) delete q.requestKey;
    });
    const prev = L.db;
    L.db = db;
    try { L.save(); } catch (err) { L.db = prev; throw err; }
    return {id};
  }

  function mount(shell, ctx, focus = false) {
    shell.innerHTML = markup(ctx);
    shell.setAttribute('aria-label',labels[ctx.intent]);
    bind(shell,ctx);
    if (focus) focusName(shell);
  }
  function focusName(shell) {
    const name = shell.querySelector('[name=name]');
    if (name) name.focus({preventScroll:true});
    shell.scrollIntoView({block:'start'});
  }
  function receipt(shell, id, ctx) {
    shell.innerHTML = `<div class="iq-receipt" role="status" tabindex="-1">
      <h2>${icon('circle-check',30)}Request received.</h2>
      <div class="iq-ticket">Inquiry number<strong>${esc(id)}</strong></div>
      <p>Keep this number for reference. This demo saved your request locally. No email was sent.</p>
      <div class="iq-actions"><a class="btn" href="#/machinery">Back to Machinery ${icon('arrow-right')}</a>
      <button type="button" class="btn outline">Start a New Request</button></div><a class="iq-textlink" href="#/admin/inquiries/${encodeURIComponent(id)}">View in demo inbox ${icon('arrow-right',17)}</a></div>`;
    shell.querySelector('button').onclick = () => {
      if (ctx.machine) {
        const live = published(L.read(),ctx.machine.code);
        if (!live || intentFor[live.status] !== ctx.intent) { L.refresh(); return; }
      }
      mount(shell,{...ctx,values:undefined,consentAt:'',version:L.read().site.privacyVersion},true);
    };
    shell.firstElementChild.focus({preventScroll:true});
    shell.scrollIntoView({block:'center'});
  }
  function bind(shell,ctx) {
    const form = shell.querySelector('form');
    const submit = form.querySelector('[type=submit]');
    const normal = submit.innerHTML;
    const alert = form.querySelector('.iq-alert');
    const modes = [...shell.querySelectorAll('[data-iq-mode]')];
    const consent = form.elements.consent;
    let locked = false, blocked = false, retry = false, token = randomCode(24);
    let previous = '';
    const updateCount = () => {
      const left = 2000 - count(form.elements.message.value);
      const out = form.querySelector('#iq-count');
      out.textContent = left < 0 ? -left + ' over the limit' : left + ' characters remaining';
      out.classList.toggle('iq-over',left < 0);
    };
    const message = form.elements.message;
    const shortcuts = [...form.querySelectorAll('[data-request]')];
    function syncMessage() {
      updateCount();
      const lines = message.value.split('\n');
      shortcuts.forEach(btn => btn.setAttribute('aria-pressed',String(lines.includes(quickRequests[btn.dataset.request][1]))));
    }
    shortcuts.forEach(btn => btn.onclick = () => {
      const text = quickRequests[btn.dataset.request][1];
      const lines = message.value.split('\n');
      const index = lines.indexOf(text);
      if (index >= 0) lines.splice(index,1);
      else if (!lines.at(-1)) lines[lines.length-1] = text;
      else lines.push(text);
      message.value = lines.join('\n');
      message.dispatchEvent(new Event('input',{bubbles:true}));
    });
    syncMessage();
    countryPicker(form);
    message.addEventListener('input',syncMessage);
    consent.onchange = () => { ctx.consentAt = consent.checked ? new Date().toISOString() : ''; };
    function edit(e) {
      if (!e.target.name) return;
      const msg = form.querySelector('#iq-' + e.target.name + '-err');
      if (msg) msg.textContent = '';
      e.target.removeAttribute('aria-invalid');
    }
    form.addEventListener('input',edit);
    form.addEventListener('change',edit);
    modes.forEach(btn => btn.onclick = () => {
      const intent = btn.dataset.iqMode;
      if (ctx.intent === intent || locked) return;
      const values = collect(form);
      if (values.message === ctx.start) values.message = '';
      mount(shell,{intent,values,version:ctx.version,consentAt:ctx.consentAt},true);
    });
    function notice(title,body,action,handler) {
      alert.innerHTML = `<strong>${esc(title)}</strong><p>${esc(body)}</p>${action ? `<button class="btn outline small" type="button">${esc(action)}</button>` : ''}`;
      if (action) alert.querySelector('button').onclick = handler;
      alert.focus({preventScroll:true});
      alert.scrollIntoView({block:'center'});
    }
    function handle(result) {
      if (result.id) { receipt(shell,result.id,ctx); return; }
      if (result.problem === 'save') {
        retry = true;
        submit.textContent = 'Retry';
        notice('We couldn’t confirm your request.','Your details are still here. Retry to check for an existing request before saving.');
      } else if (result.problem === 'changed') {
        blocked = true;
        submit.disabled = true;
        notice('Your request has changed.','Start a new request to submit your edited details.','Start a New Request',() => {
          mount(shell,{...ctx,values:collect(form)},true);
        });
      } else if (result.problem === 'privacy') {
        ctx.version = result.version;
        consent.checked = false;
        ctx.consentAt = '';
        previous = '';
        token = randomCode(24);
        notice('Privacy Notice updated.','Please review version ' + ctx.version + ' and confirm your agreement again.');
        consent.focus({preventScroll:true});
      } else if (result.problem === 'rate') {
        blocked = true;
        submit.disabled = true;
        notice('Please wait before submitting another request.','');
        const tick = () => {
          if (!alert.isConnected) return;
          const remaining = Math.ceil((result.until-Date.now())/1000);
          if (remaining <= 0) {
            alert.textContent = '';
            submit.disabled = blocked = false;
            return;
          }
          alert.querySelector('p').textContent = 'The demo allows five requests in ten minutes per browser. Try again in ' +
            Math.floor(remaining/60) + ' min ' + (remaining%60) + ' sec.';
          setTimeout(tick,1000);
        };
        tick();
      } else if (result.problem === 'stock') {
        blocked = true;
        submit.disabled = true;
        const m = result.next;
        const intent = m ? intentFor[m.status] : 'find';
        const message = m ? 'This machine is now ' + m.status + '. Choose how to continue before submitting.'
          : 'This listing is no longer available. You can send a general machine request instead.';
        notice('Availability changed.',message,labels[intent],() => {
          const draft = {intent,values:collect(form),version:ctx.version,consentAt:ctx.consentAt};
          if (intent === 'similar' || intent === 'find') {
            transfer = draft;
            L.go('/contact?intent=' + intent + (m ? '&code=' + encodeURIComponent(m.code) : ''));
          } else {
            mount(shell,{...draft,machine:m},true);
          }
        });
      }
    }

    form.onsubmit = async e => {
      e.preventDefault();
      if (locked || blocked) return;
      const values = collect(form);
      if (!validate(form,values)) return;
      const signature = JSON.stringify([ctx.intent,ctx.machine?.code,ctx.version,values]);
      if (previous && signature !== previous) { handle({problem:'changed'}); return; }
      previous = signature;
      alert.textContent = '';
      locked = true;
      submit.disabled = true;
      submit.textContent = 'Sending…';
      modes.forEach(b => b.disabled = true);
      form.setAttribute('aria-busy','true');
      const controls = [...form.querySelectorAll('input,textarea,[data-request]')];
      controls.forEach(f => f.disabled = true);
      await new Promise(resolve => setTimeout(resolve,320));
      if (!form.isConnected) return;
      let result;
      try {
        const run = () => commit(ctx,values,token,retry);
        result = navigator.locks?.request ? await navigator.locks.request('lihua-demo-inquiries',run) : run();
      } catch { result = {problem:'save'}; }
      locked = false;
      submit.disabled = false;
      submit.innerHTML = normal;
      controls.forEach(f => f.disabled = false);
      modes.forEach(b => b.disabled = false);
      form.removeAttribute('aria-busy');
      if (!['save','changed'].includes(result.problem)) previous = '';
      handle(result);
    };
  }
  L.bindInquiry = () => {
    const shell = document.getElementById('iq-shell');
    if (!shell || !pending) return;
    bind(shell,pending);
    if (pending.focus) focusName(shell);
    pending = null;
  };
  L.openInquiry = m => {
    const shell = document.getElementById('machine-form');
    if (!shell || !m?.published) return;
    if (m.status === 'sold') {
      L.go('/contact?intent=similar&code=' + encodeURIComponent(m.code));
      return;
    }
    shell.hidden = false;
    shell.classList.add('iq-shell');
    if (shell.querySelector('form,.iq-receipt')) { focusName(shell); return; }
    mount(shell,{intent:intentFor[m.status],machine:m,version:L.db.site.privacyVersion},true);
  };
})();
