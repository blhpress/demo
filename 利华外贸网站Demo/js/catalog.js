(() => {
  'use strict';
  const L = window.LH, e = x => L.esc(x ?? ""), icon = name => L.icon(name,20);
  const types = { offset: 'Offset Presses', postpress: 'Postpress Equipment' };
  const labels = { q:'Search', type:'Category', brand:'Brand', model:'Model', from:'From', to:'To', colors:'Colors' };
  const clean = x => String(x ?? '').toLowerCase().replace(/\s/g,'');
  const brand = s => clean(s) === 'kba' ? 'Koenig & Bauer' : s;
  const unique = arr => [...new Set(arr.filter(Boolean))].sort((a,b) => a.localeCompare(b, 'en', {numeric:true}));
  const size = 12;
  const stock = () => L.buyerMachines(L.db).filter(m => m.published && ['preview','available','reserved'].includes(m.status));
  const models = (items,b) => unique(items.filter(m => !b || brand(m.brand)===b).map(m=>m.model));
  const url = s => L.url('/machinery', {...s, page:(+s.page>1?s.page:'')});
  const fit = value => [...String(value || '').trim()].slice(0,80).join('');
  function state(items) {
    const s = {};
    for(const k in labels) s[k] = L.params.get(k)?.trim() || '';
    s.q = fit(s.q);
    s.type = Object.hasOwn(types,s.type) ? s.type : '';
    s.brand = brand(s.brand);
    s.brand = items.map(m=>brand(m.brand)).find(b=>clean(b)===clean(s.brand)) || s.brand;
    if(s.type === 'postpress') s.colors='';
    s.page = Math.max(1,Math.floor(Number(L.params.get('page'))||1));
    return s;
  }
  function validate(s) {
    const year = +L.today().slice(0,4);
    if([s.from,s.to].some(y=>y && (!/^\d{4}$/.test(y) || +y < 1900 || +y > year))) return 'Enter a year from 1900 to '+ year +'.';
    if(s.from && s.to && +s.from > +s.to) return 'The start year must be no later than the end year.';
    return '';
  }
  function match(items,s) {
    const q = clean(s.q), exact = q && items.find(m => clean(m.code) === q);
    return items.filter(m =>
      (exact ? m===exact : clean(m.model).includes(q) || clean(m.title).includes(q)) &&
      (!s.type || s.type===m.type) && (!s.brand || s.brand===brand(m.brand)) &&
      (!s.model || s.model===m.model) && (!s.from || +m.year >= +s.from) &&
      (!s.to || (+m.year > 0 && +m.year <= +s.to)) &&
      (!s.colors || (m.type==='offset' && m.colors && +m.colors===+s.colors))
    ).sort((a,b)=>Number(b.status==='preview')-Number(a.status==='preview') || a.status.localeCompare(b.status) ||
      Date.parse(b.publishedAt)-Date.parse(a.publishedAt) || a.code.localeCompare(b.code,'en'));
  }
  function options(list,selected,label) {
    return '<option value="">All '+label+'</option>'+list.map(v=>
      '<option value="'+e(v)+'"'+(String(v)===selected?' selected':'')+'>'+e(v)+'</option>').join('');
  }
  function fields(s,items) {
    const select = (key,all) => '<label class="mc-field">'+labels[key]+'<select name="'+key+'">'+
      options(all,s[key],key==='brand'?'brands':key==='colors'?'colors':'models')+'</select></label>';
    const years = ['from','to'].map(k=>'<label class="mc-field">Year '+k+
      '<input type="text" inputmode="numeric" name="'+k+'" maxlength="4" value="'+e(s[k])+'" placeholder="Any" autocomplete="off"></label>').join('');
    const category = [['','All machinery'],...Object.entries(types)].map(([k,v])=>
      '<label class="mc-choice"><input type="radio" name="type" value="'+k+'"'+(k===s.type?' checked':'')+'>'+v+
      '<small>'+items.filter(m=>!k || k===m.type).length+'</small></label>').join('');
    return '<div class="mc-fields"><fieldset><legend>Category</legend>'+category+'</fieldset>'+
      select('brand',unique(items.map(m=>brand(m.brand))))+select('model',models(items,s.brand))+
      '<div class="mc-years">'+years+'</div><p class="mc-invalid" role="alert"></p>'+
      '<div data-colors'+(s.type==='postpress'?' hidden':'')+'>'+select('colors',Array.from({length:20},(_,i)=>i+1))+'</div></div>';
  }
  const labelText = (s,k) => labels[k]+': '+(k==='type'?types[s[k]]:s[k]);
  function findLink(s) {
    const selected=Object.keys(labels).filter(k=>s[k]).map(k=>labelText(s,k));
    return e(L.url('/contact',{intent:'find',need:selected.length ? 'Please help me find a machine with the following requirements.\n'+selected.join('\n'):''}));
  }
  function clearOne(s,key) {
    const next={...s,[key]:'',page:1};
    return '<a class="mc-tag" href="'+e(url(next))+'" aria-label="Remove '+e(labelText(s,key))+'"><span>'+e(labelText(s,key))+'</span>'+icon('x')+'</a>';
  }
  function pageNav(s,pages) {
    if(pages<2) return '';
    const link=(p,title,content)=>'<a class="mc-icon" href="'+e(url({...s,page:p}))+'" aria-label="'+title+'"'+(p===s.page?' aria-current="page"':'')+'>'+content+'</a>';
    let html=s.page>1?link(s.page-1,'Previous page',icon('chevron-left')):'';
    for(let p=1;p<=pages;p++){
      if(p===1 || p===pages || Math.abs(p-s.page)<2) html+=link(p,'Page '+p,p);
      else if(Math.abs(p-s.page)===2) html+='…';
    }
    return '<nav class="mc-pages" aria-label="Machinery pages">'+html+(s.page<pages?link(s.page+1,'Next page',icon('chevron-right')):'')+'</nav>';
  }
  function results(s,items,pages,mode) {
    const find='<a class="mc-btn" href="'+findLink(s)+'">Find a Machine '+icon('arrow-right')+'</a>';
    if(mode==='error') return '<div class="mc-empty" role="alert">'+icon('alert-circle')+'<h2>We couldn’t load the machinery list.</h2><p>Your search and filters are still here.</p><button class="mc-btn" data-retry>Retry</button></div>';
    if(mode==='loading') return '<div class="mc-empty" role="status"><div class="mc-wait"></div><h2>Loading machinery…</h2></div>';
    if(!items.length) return '<div class="mc-empty">'+icon('search')+'<h2>No machines found</h2><p>Try a different model or remove a filter. We can also help you find a machine.</p>'+find+'</div>';
    return '<div class="mc-grid">'+items.slice((s.page-1)*size,s.page*size).map(m=>L.card(m,true)).join('')+'</div>'+
      pageNav(s,pages)+'<div class="mc-note"><div><h2>Looking for a different machine?</h2><p>Tell us which model and specifications you need.</p></div>'+find+'</div>';
  }
  function canonicalize(s,mode) {
    const hash=url({...s,demo:mode||''});
    if(location.hash!==hash) {
      history.replaceState(history.state,'',hash);
      L.params = new URLSearchParams(hash.split('?')[1]||'');
    }
  }
  L.catalog = () => {
    const items=stock(), s=state(items), invalid=validate(s);
    const matches=match(items,invalid?{...s,from:'',to:''}:s);
    const pages=Math.max(1,Math.ceil(matches.length/size));
    s.page=Math.min(pages,s.page);
    const demo=['loading','error'].includes(L.params.get('demo'))?L.params.get('demo'):'';
    const mode=L.db.demo?.loadFail?'error':demo;
    canonicalize(s,demo);
    const active=Object.keys(labels).filter(k=>s[k]), count=active.filter(k=>k!=='q').length;
    const drawer='<dialog class="mc-dialog mc-filters" aria-label="Filter machinery"><form><div class="mc-filter-title"><h2>Filters</h2><button class="mc-icon" type="button" data-cancel aria-label="Close filters">'+icon('x')+'</button></div>'+fields(s,items)+
      '<div class="mc-dialog-actions"><button class="mc-link" type="button" data-reset>Clear All</button><button class="mc-link" type="button" data-cancel>Cancel</button><button class="mc-btn" type="submit">Apply</button></div></form></dialog>';
    return `<div class="mc"><div class="mc-wrap">
      <nav class="mc-crumb" aria-label="Breadcrumb"><a href="#/">Home</a> / <span>Machinery</span></nav>
      <div class="mc-head"><h1>Machinery</h1>
      <form class="mc-search" role="search">
        <label class="mc-label" for="mc-q">Search by model or reference number</label>
        <div class="mc-search-row"><input id="mc-q" type="search" name="q" placeholder="e.g. XL 106" value="${e(s.q)}" autocomplete="off">
          <button type="submit" class="mc-btn">${icon('search')} Search</button></div>
      </form></div>
      <div class="mc-body">
        <form class="mc-filters mc-sidebar" aria-label="Filter machinery">
          <div class="mc-filter-title"><h2>${icon('adjustments-horizontal')} Filters</h2>
          <a class="mc-link" href="#/machinery">Clear All</a></div>${fields(s,items)}
        </form>
        <section aria-label="Machinery results" aria-live="polite">
        <div class="mc-row">
          <h2>${mode?'Machinery':matches.length+' machine'+(matches.length===1?'':'s')}</h2>
          ${mode?'':'<span class="mc-page-count">Page '+s.page+' of '+pages+'</span>'}
          <button type="button" class="mc-btn mc-outline mc-mobile" aria-haspopup="dialog" data-filters>${icon('adjustments-horizontal')} Filters${count?' ('+count+')':''}</button>
        </div>
        <div class="mc-tags">${active.map(k=>clearOne(s,k)).join('')}${active.length?'<a class="mc-link mc-mobile" href="#/machinery">Clear All</a>':''}</div>
        ${results(s,matches,pages,mode)}
        </section>
      </div>${drawer}</div></div>`;
  };

  function bindListing(el) {
    const items=stock(), s=state(items), search=el.querySelector('.mc-search'), desktop=el.querySelector('.mc-sidebar');
    const dialog=el.querySelector('.mc-dialog'), mobile=dialog.querySelector('form');
    const goto=next=>{ const h=url({...next,page:1}); if(location.hash!==h) L.go(h.slice(1)); };
    const verify=form=>{
      const data=Object.fromEntries(new FormData(form)), error=validate(data);
      form.querySelector('.mc-invalid').textContent=error;
      for(const k of ['from','to']) form.elements[k].setAttribute('aria-invalid',String(!!error));
      return !error;
    };
    search.elements.q.oninput=ev=>{
      const input=ev.target;
      if([...input.value].length>80) input.value=[...input.value].slice(0,80).join('');
    };
    search.onsubmit=ev=>{
      ev.preventDefault();
      if(!matchMedia('(min-width:1024px)').matches || verify(desktop)) goto({...s,q:fit(search.elements.q.value)});
    };
    const apply=(form,focusError=false)=>{
      if(!verify(form)){
        if(focusError)form.querySelector('input[aria-invalid=true]')?.focus();
        return;
      }
      const next={...s,...Object.fromEntries(new FormData(form))};
      if(form===mobile){
        if(mobile.dataset.reset)next.q='';
        dialog.close();
      }
      goto(next);
    };
    for(const form of [desktop,mobile]){
      form.onsubmit=ev=>{ev.preventDefault();apply(form,true)};
      form.onkeydown=ev=>{
        if(ev.key==='Enter' && ev.target.type==='text'){
          ev.preventDefault(); apply(form,true);
        }
      };
      form.onchange=({target})=>{
        if(target.name==='brand'){
          const available=models(items,target.value), select=form.elements.model;
          select.innerHTML=options(available,select.value,'models');
        }
        if(target.name==='type'){
          const hide=target.value==='postpress';
          form.querySelector('[data-colors]').hidden=hide;
          if(hide)form.elements.colors.value='';
        }
        if(form===desktop)apply(form);
        else verify(form);
      };
      verify(form);
    }
    el.querySelector('[data-filters]').onclick=()=>{
      mobile.querySelector('.mc-fields').outerHTML=fields(s,items);
      delete mobile.dataset.reset;
      verify(mobile); dialog.showModal(); dialog.scrollTop=0;
    };
    mobile.querySelector('[data-reset]').onclick=()=>{
      mobile.querySelector('.mc-fields').outerHTML=fields({},items);
      mobile.elements.type.value='';
      mobile.dataset.reset='1';
    };
    mobile.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>dialog.close());
    dialog.onclick=ev=>{if(ev.target===dialog)dialog.close()};
    const retry=el.querySelector('[data-retry]');
    const reload=()=>{
      if(!el.isConnected || L.path!=='/machinery') return;
      if(L.db.demo?.loadFail){
        L.db=L.read();
        L.db.demo.loadFail=false;
        try { L.save(); } catch { L.db.demo.loadFail=true; L.toast('Unable to save. Please try again.');return; }
      }
      canonicalize(s,''); L.refresh();
    };
    if(retry) retry.onclick=reload;
    else if(L.params.get('demo')==='loading') setTimeout(reload,1800);
    el.querySelector('.mc-grid')?.addEventListener('click',ev=>{
      const link=ev.target.closest('a');
      if(link && !ev.ctrlKey && !ev.metaKey) backLink={target:link.hash,url:location.hash};
    });
  }
  let backLink = null;

  // Only explicitly public fields are used to build a machine record.
  function specs(m) {
    const pairs=[['Category',types[m.type]],['Manufacturer',brand(m.brand)],['Model',m.model],['Year',m.year || 'Unknown']];
    if(m.type==='offset'){
      if(m.colors) pairs.push(['Colors',m.colors]);
      const {sheet,count}=L.pressSpecs(m);
      if(sheet) pairs.push(['Max. sheet size',sheet]);
      if(count!=null) pairs.push(['Impressions',count.toLocaleString('en-US')]);
      for(const [k,name] of [['perfecting','Perfecting'],['coating','Coating'],['uv','UV']]){
        if(typeof m[k]==='boolean') pairs.push([name,m[k]?'Yes':'No']);
      }
    }
    if(m.size) pairs.push(['Size',m.size]);
    if(m.speed) pairs.push(['Speed',m.speed]);
    if(m.countryOfUse) pairs.push(['Country of use',m.countryOfUse]);
    return specList(pairs);
  }
  function purchaseInfo(m){
    if(m.status==='sold')return '';
    const rows=L.purchaseFields.map(([key,label])=>[label,m[key]]).filter(([,value])=>value?.trim());
    if(!rows.length)return '';
    return '<section class="md-purchase"><h2>Inspection &amp; delivery'+
      (m.code==='DEMO-A'?' <small>Sample data</small>':'')+'</h2>'+specList(rows)+'</section>';
  }
  function specList(pairs){
    return '<dl class="md-list">'+pairs.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+e(v)+'</dd></div>').join('')+'</dl>';
  }
  function videoLink(value){
    if(!value)return null;
    let u;
    try {u=new URL(value)} catch{return null}
    if(u.protocol!=='https:' || u.username || u.password || u.port) return null;
    const host=u.hostname.replace(/^(www\.|m\.)/,''), seg=u.pathname.split('/').filter(Boolean);
    if(['vimeo.com','player.vimeo.com'].includes(host)){
      const id=seg[0]==='video'?seg[1]:seg[0];
      return /^\d+$/.test(id)?'https://player.vimeo.com/video/'+id:null;
    }
    if(!['youtu.be','youtube.com','youtube-nocookie.com'].includes(host))return null;
    const id=host==='youtu.be'?seg[0]:seg[0]==='watch'?u.searchParams.get('v'):['embed','shorts','live'].includes(seg[0])?seg[1]:null;
    return /^[\w-]{11}$/.test(id)?'https://www.youtube-nocookie.com/embed/'+id:null;
  }
  function gallery(m){
    const photos=m.images, alt=(i)=>e(m.mediaMeta?.[i]?.alt || m.alts?.[i] || m.title+' · photo '+(i+1));
    const prev='<button class="mc-icon md-prev" type="button" data-step="-1" aria-label="Previous photo">'+icon('chevron-left')+'</button>';
    const next='<button class="mc-icon md-next" type="button" data-step="1" aria-label="Next photo">'+icon('chevron-right')+'</button>';
    const modelPreview = m.video==='https://www.youtube.com/watch?v=YhSYQb3DWNM';
    const multi=photos.length>1, buttons=multi?prev+next:'';
    const main='<img data-main alt="'+alt(0)+'" src="'+e(photos[0])+'" fetchpriority="high">';
    const missing='<span class="md-missing" hidden>'+icon('photo-off')+' Photo unavailable</span>';
    return `<section class="md-gallery" aria-label="Machine photos" aria-roledescription="carousel">
      <div class="md-stage" data-swipe>
        <button type="button" data-open aria-label="Enlarge machine photo">${main}${missing}<span class="md-enlarge">${icon('zoom-in')}</span></button>
        ${multi?'<span class="md-counter" aria-live="polite">1 / '+photos.length+'</span>':''}${buttons}
      </div>
      ${multi?'<div class="md-thumbs">'+photos.map((src,i)=>
        '<button class="md-thumb" type="button" data-photo="'+i+'" aria-label="View photo '+(i+1)+'" aria-pressed="'+(!i)+'">'+
        '<img src="'+e(src)+'" loading="lazy" alt="'+alt(i)+'"></button>'
      ).join('')+'</div>':''}
      ${modelPreview?'<a class="mc-link" href="'+e(m.video)+'" target="_blank" rel="noopener noreferrer">'+icon('player-play')+' Watch model overview on YouTube '+icon('external-link',16)+'</a>':videoLink(m.video)?'<button type="button" class="mc-link" data-video>'+icon('player-play')+' Watch video</button>':''}
      <dialog class="md-view" aria-label="Enlarged photo">
        <div class="md-view-bar"><span>${e(m.code)}</span><span class="md-counter" aria-live="polite">1 / ${photos.length}</span>
          <button class="mc-icon" type="button" data-dismiss aria-label="Close gallery" autofocus>${icon('x')}</button></div>
        <div class="md-enlarged" data-swipe><img data-large alt="">${missing}${buttons}</div>
      </dialog>
      ${!modelPreview&&videoLink(m.video)?'<dialog class="md-view md-video" aria-label="Machine video"><div class="md-view-bar"><span>'+e(m.code)+' · Video</span><button data-dismiss type="button" aria-label="Close video" class="mc-icon">'+icon('x')+'</button></div><div data-player></div><a class="mc-link" href="'+e(m.video)+'" rel="noopener noreferrer" target="_blank">Video not playing? Open it in a new tab '+icon('arrow-right')+'</a></dialog>':''}
    </section>`;
  }
  function primary(m) {
    if(m.status==='sold') return '<a class="mc-btn" href="'+e(L.url('/contact',{intent:'similar',code:m.code}))+'">Find a Similar Machine '+icon('arrow-right')+'</a>';
    return '<button class="mc-btn" type="button" aria-expanded="false" aria-controls="machine-form" data-inquire>'+
      (m.status==='reserved'?'Join Waitlist':'Request a Quote')+icon('arrow-right')+'</button>';
  }
  function chat(m) {
    const num=String(L.db.site.whatsapp||'').replace(/\D/g,'');
    if(!num || m.status==='sold')return '';
    const link=location.protocol==='file:'?'https://lihua.example/machinery/'+encodeURIComponent(m.code):location.href;
    const text='I’m interested in machine '+m.code+'. '+link;
    return '<a class="mc-btn mc-outline" href="https://wa.me/'+num+'?text='+encodeURIComponent(text)+'" target="_blank" rel="noopener noreferrer">'+icon('brand-whatsapp')+' WhatsApp</a>';
  }
  function configuration(groups){
    if(!groups?.length)return '';
    return '<section class="md-equipment"><h2>Equipment &amp; configuration</h2><div>'+
      groups.map(([heading,items])=>'<section><h3>'+e(heading)+'</h3><ul>'+
        items.map(item=>'<li>'+e(item)+'</li>').join('')+'</ul></section>').join('')+
      '</div></section>';
  }
  L.detail = m => {
    if(!m?.published) return '<div class="mc mc-wrap"><h1>Page Not Found</h1><a class="mc-link" href="#/machinery">Back to Machinery</a></div>';
    // Keep the listing return path on this specific history entry.
    if(backLink?.target===location.hash){
      history.replaceState({...history.state,fromCatalog:backLink.url},'');
    }
    backLink=null;
    const back=history.state?.fromCatalog || '#/machinery';
    const paragraphs=String(m.description||'').split(/\r?\n/).map(p=>p.trim()).filter(Boolean);
    const note=m.status==='reserved'?'Join the waitlist to express your interest if this machine becomes available. This does not reserve it.':
      m.status==='sold'?'This machine has been sold. We can look for a similar model using this reference.':'';
    return `<article class="md" data-code="${e(m.code)}"><div class="mc-wrap">
      <nav class="mc-crumb" aria-label="Machinery"><a data-back href="${e(back)}">${icon('arrow-left')} Back to Machinery</a></nav>
      <div class="md-layout">
        <header class="md-heading">${L.status(m)}<h1>${e(m.title)}</h1>
          ${m.status==='preview'?'':'<p class="md-meta">Reference <b>'+e(m.code)+'</b></p>'}</header>
        ${gallery(m)}
        <div class="md-data">
          ${note?'<p class="md-note">'+note+'</p>':''}
          <div class="md-actions">${primary(m)}${chat(m)}</div>
          ${purchaseInfo(m)}
          <h2>Specifications</h2>${specs(m)}
        </div>
      </div>
      <div id="machine-form" hidden></div>
      ${configuration(m.configuration)}
      ${paragraphs.length?'<section class="md-config"><h2>Configuration &amp; condition</h2><div>'+paragraphs.map(p=>'<p>'+e(p)+'</p>').join('')+'</div></section>':''}
      ${m.country?'<div class="md-location">'+icon('map-pin')+' Location <strong>'+e(m.country)+'</strong></div>':''}
    </div></article>`;
  };
  function bindDetail(el){
    const m=L.buyerMachines(L.db).find(item=>item.code===el.dataset.code && item.published);
    if(!m)return;
    const q=selector=>el.querySelector(selector), all=selector=>el.querySelectorAll(selector);
    const viewer=q('.md-view'), main=q('[data-main]'), large=q('[data-large]'), total=m.images.length;
    let current=0, lastSwipe=0;
    const show=(img,index)=>{
      img.hidden=false;
      img.nextElementSibling.hidden=true;
      img.alt=m.mediaMeta?.[index]?.alt || m.alts?.[index] || m.title+' · photo '+(index+1);
      img.src=m.images[index];
    };
    for(const img of [main,large]){
      img.onerror=()=>{img.hidden=true;img.nextElementSibling.hidden=false;};
      if(img===main && img.complete && !img.naturalWidth) img.onerror();
    }
    function change(index) {
      current=(index+total)%total;
      show(main,current);
      if(viewer.open)show(large,current);
      all('.md-counter').forEach(c=>c.textContent=(current+1)+' / '+total);
      all('[data-photo]').forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(current===i));
        if(i===current){
          const row=b.parentElement, r=row.getBoundingClientRect(), br=b.getBoundingClientRect();
          if(br.left<r.left || br.right>r.right) row.scrollLeft+=br.left-r.left-(r.width-br.width)/2;
        }
      });
    }
    q('[data-open]').onclick=()=>{
      if(Date.now()-lastSwipe<300)return;
      show(large,current); viewer.showModal();
    };
    const play=q('[data-video]');
    if(play) {
      const modal=q('.md-video'), player=q('[data-player]');
      play.onclick=()=>{
        const frame=document.createElement('iframe');
        frame.title=m.title+' video'; frame.src=videoLink(m.video);
        frame.allowFullscreen=true; frame.referrerPolicy='strict-origin-when-cross-origin';
        player.replaceChildren(frame); modal.showModal();
      };
      modal.onclose=()=>player.replaceChildren();
    }
    all('.md-view').forEach(d=>{
      d.querySelector('[data-dismiss]').onclick=()=>d.close();
      d.onclick=ev=>{if(ev.target===d)d.close()};
    });
    if(total>1){
      all('[data-step]').forEach(b=>b.onclick=()=>change(current+Number(b.dataset.step)));
      all('[data-photo]').forEach(b=>b.onclick=()=>change(+b.dataset.photo));
      q('.md-gallery').onkeydown=ev=>{
        if(ev.key==='ArrowRight' || ev.key==='ArrowLeft'){
          ev.preventDefault(); change(current+(ev.key==='ArrowRight'?1:-1));
        }
      };
      all('[data-swipe]').forEach(area=>{
        let start;
        area.ontouchstart=ev=>{start=ev.touches.length===1?ev.touches[0]:null};
        area.ontouchend=ev=>{
          if(!start)return;
          const t=ev.changedTouches[0], x=t.clientX-start.clientX, y=t.clientY-start.clientY;
          if(Math.abs(x)>42 && Math.abs(x)>Math.abs(y)*1.4){
            lastSwipe=Date.now(); change(current+(x<0?1:-1));
          }
          start=null;
        };
      });
    }
    all('[data-inquire]').forEach(button=>button.onclick=()=>{
      const form=q('#machine-form');
      if(form.hidden) L.openInquiry(m);
      else {
        form.scrollIntoView({block:'start'});
        form.querySelector('input,button,a')?.focus({preventScroll:true});
      }
      all('[data-inquire]').forEach(b=>b.setAttribute('aria-expanded','true'));
    });
    if(history.state?.fromCatalog && history.length>1) q('[data-back]').onclick=ev=>{
      if(ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey)return;
      ev.preventDefault(); history.back();
    };
  }
  L.bindCatalog=()=>{
    const listing=document.querySelector('#page .mc'), detail=document.querySelector('#page .md');
    if(listing)bindListing(listing);
    if(detail)bindDetail(detail);
  };
})();
