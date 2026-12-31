(() => {
'use strict';
const L=window.LH, e=L.esc, i=L.icon;
const logo=`<a class="logo" href="#/" aria-label="Lihua home"><svg viewBox="0 0 186 48" width="165" height="43" fill="currentColor" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3.4"><path d="M3.1 21A21.5 21.5 0 0 1 45 18.7M45.5 27A21.5 21.5 0 0 1 3.7 30"/><path d="M10.2 34.5 24.5 9.8l14.2 24.7M14 28h15.5M23 21l8.6 13.5M31.5 17l7.2 11.5"/></g><circle cx="3" cy="25" r="2.6"/><circle cx="45.6" cy="23" r="2.6"/><g transform="translate(60 10)skewX(-11)"><path d="M0 0h7.2v22.1h16V28H0zM27 0h7.3v28H27zM39 0h7.2v10.7h12.5V0H66v28h-7.3V16.6H46.2V28H39zM70 0h7v16.7q0 6.1 6.5 6.1t6.5-6.1V0h7v17q0 11.8-13.5 11.8T70 17z"/><path fill-rule="evenodd" d="M109 0h8.1l12.7 28h-7.9l-2.3-5.5h-13.2L104 28h-7.7Zm4 6.6-4.3 10.5h8.5Z"/></g></svg></a>`;
const headerLinks=[['/parts','Spare Parts'],['/services','Services'],['/about','About Us'],['/contact?intent=general','Contact Us']];
const navLink=([p,t])=>`<a href="#${p}" ${L.path===p.split('?')[0]?'aria-current="page"':''}>${e(t)}</a>`;
const link=(p,t,cls='line-link',ic='arrow-right')=>`<a class="${cls}" href="#${e(p)}">${e(t)}${i(ic,20)}</a>`;
const find=()=>link('/contact?intent=find','Find a Machine','btn nav-find','arrow-up-right');
const categoryLinks=[['/machinery','All Machinery'],['/machinery?type=offset','Offset Presses'],['/machinery?type=postpress','Postpress Equipment']];
L.header=()=>`<header class="site-head"><div class="wrap mast">
${logo}
<nav class="main-nav" id="main-nav" aria-label="Main navigation">
<div class="nav-inventory"><div class="nav-tab"><a href="#/machinery" ${L.path.startsWith('/machinery')?'aria-current="page"':''}>Machinery</a><button id="inventory-toggle" aria-label="Machinery categories" aria-expanded="false" aria-controls="inventory-nav">${i('chevron-down',17)}</button></div>
<div id="inventory-nav" class="nav-drop" hidden>${categoryLinks.map(([p,t])=>link(p,t,'')).join('')}</div></div>
${headerLinks.map(navLink).join('')}
</nav><div class="head-actions">${find()}<button class="nav-toggle" aria-label="Open menu" id="main-toggle" aria-expanded="false" aria-controls="main-nav">${i('menu',28)}</button></div>
</div></header>`;
L.bindHeader=signal=>{
 const head=document.querySelector('.site-head'),tab=document.getElementById('inventory-toggle'),main=document.getElementById('main-toggle'),drop=document.getElementById('inventory-nav');
 if(!head)return;
 const menu=state=>{head.classList.toggle('open',state);main.setAttribute('aria-expanded',state);main.setAttribute('aria-label',state?'Close menu':'Open menu');main.innerHTML=i(state?'x':'menu',28);if(!state)more(false)};
 const more=state=>{tab.setAttribute('aria-expanded',state);drop.hidden=!state};
 main.onclick=ev=>{const show=!head.classList.contains('open');menu(show);if(show&&ev.detail===0)head.querySelector('.nav-tab a').focus()};
 tab.onclick=()=>more(drop.hidden);
 document.addEventListener('click',ev=>{if(!ev.composedPath().includes(head)||ev.target.closest('a'))menu(false);else if(!ev.target.closest('.nav-inventory'))more(false)},{signal});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){if(!drop.hidden){more(false);tab.focus()}else if(head.classList.contains('open')){menu(false);main.focus()}}},{signal});
 head.addEventListener('focusout',ev=>{if(ev.relatedTarget&&!head.contains(ev.relatedTarget))menu(false)});
};
L.footer=()=>{
 const s=L.db.site;
 return `<footer class="site-foot"><div class="wrap"><div class="foot-cols">
 <div class="foot-name">${logo}<p>${e(s.company)}</p></div>
 <div><h3>Machinery</h3>${categoryLinks.map(navLink).join('')}${navLink(['/contact?intent=find','Find a Machine'])}</div>
 <div><h3>Company</h3>${headerLinks.map(navLink).join('')}</div>
 <div><h3>Get in touch</h3>${s.email?`<a href="mailto:${e(s.email)}">${i('mail',18)}${e(s.email)}</a>`:''}
 ${s.phone?`<a href="tel:${e(s.phone.replace(/[^+0-9]/g,''))}">${i('phone',18)}${e(s.phone)}</a>`:''}
 ${s.whatsapp?`<a href="https://wa.me/${s.whatsapp.replace(/\D/g,'')}" target="_blank" rel="noopener">${i('brand-whatsapp',18)}WhatsApp</a>`:''}
 ${s.address?`<p>${i('map-pin',18)}${e(s.address)}</p>`:''}</div>
 </div><div class="foot-end"><span>© ${new Date().getFullYear()} LIHUA · Demo inventory and illustrative photos</span>
 <div><a href="#/privacy">Privacy Notice</a><a href="#/demo">Demo Guide</a><a href="#/admin">Staff Login</a></div></div></div></footer>`;
};
const callout=(title='Can’t find the right machine?',body='Share your preferred model, year and configuration. We’ll check for a match.',target='/contact?intent=find',label='Find a Machine')=>`<div class="source-line"><div><h2>${e(title)}</h2><p>${e(body)}</p></div>${link(target,label,'btn')}</div>`;
const services=()=>L.db.services.filter(v=>v.enabled);
const serviceLink=s=>L.url('/contact',{intent:'service',service:s.title});
const paragraphs=txt=>String(txt||'').split(/\n+/g).map(a=>a.trim()).filter(Boolean).map(a=>`<p>${e(a)}</p>`).join('');
const featureList=()=>{
 let a=L.db.machines.filter(m=>m.published&&m.status==='available').sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)||a.code.localeCompare(b.code));
 return [L.showcase,...new Set([...L.db.featured.map(c=>a.find(m=>m.code===c)).filter(Boolean),...a])].slice(0,6);
};
L.home=()=>{
 const s=L.db.site,stock=featureList(),srv=services().slice(0,3);
 return `<section class="hero ${s.heroImage?'':'no-bg'}">
 <div class="hero-image">${s.heroImage?`<img id="hero-photo" fetchpriority="high" decoding="sync" src="${e(s.heroImage)}" alt="Sheetfed offset printing line">`:''}</div>
 <div class="wrap hero-wrap">
 <div class="hero-copy"><h1>${e(s.heroTitle).replace(' &amp; Finishing',' &amp;<br>Finishing')}</h1>
 <p>${e(s.heroText)}</p>
 <form class="hero-search" id="hero-search" role="search">
 <label for="quick-search" class="sr">Machine model or reference number</label>${i('search',24)}
 <input id="quick-search" name="q" type="search" maxlength="80" placeholder="${innerWidth<=400?'Model or reference number':'Search by model or reference number'}" autocomplete="off"><button type="submit" class="btn">Search</button></form>
 <div class="quick-links">${link('/machinery?type=offset','Offset Presses','','arrow-up-right')}<span></span>${link('/machinery?type=postpress','Postpress Equipment','','arrow-up-right')}</div></div>
 ${s.heroImage?`<div class="hero-slides" role="group" aria-label="Workshop photos">
 <span aria-live="polite"><b id="slide-now">01</b><span class="slide-line"></span>03</span>
 <button type="button" aria-label="Previous photo" data-slide="-1">${i('arrow-left',22)}</button>
 <button type="button" aria-label="Next photo" data-slide="1">${i('arrow-right',22)}</button>
 </div>`:''}</div></section>
 <section class="wrap feature sec"><div class="sectop"><h2>Featured Machinery</h2>${link('/machinery','View All Machinery')}</div>
 ${stock.length?`<div class="stock-grid">${stock.map(m=>L.card(m)).join('')}</div>`:callout()}
 </section>
 <section class="service-preview"><div class="wrap"><div class="service-visual"><img src="${e(srv[0]?.image||'assets/inspection.webp')}" alt="Checking a printing unit" loading="lazy"></div>
 <div class="service-info"><h2>Services</h2>
 ${srv.length?srv.map(a=>`<a href="#/services?item=${e(encodeURIComponent(a.id))}" data-service-img="${e(a.image||'assets/inspection.webp')}">${e(a.title)}${i('arrow-up-right',23)}</a>`).join(''):link('/contact?intent=general','Ask about our services')}
 ${link('/services','View All Services')}</div></div></section>
 <section class="wrap about-preview sec"><div><h2>About Lihua</h2><p>${e(s.aboutIntro)}</p>${link('/about','About Us')}${link('/parts','Spare Parts')}</div>
 ${s.aboutImages[0]?`<img loading="lazy" src="${e(s.aboutImages[0])}" alt="Printing equipment in a production hall">`:''}</section>
 <div class="wrap home-cta">${callout()}</div>`;
};
L.bindHome=()=>{
 let current=0, photos=[[L.db.site.heroImage,'Sheetfed offset printing line'],['assets/line.webp','Press units on a production line'],['assets/printing.webp','Press operator on the machine platform']];
 const photo=document.getElementById('hero-photo');
 function change(dir){current=(current+dir+photos.length)%photos.length;photo.alt=photos[current][1];photo.src=photos[current][0];document.getElementById('slide-now').textContent='0'+(current+1);document.querySelector('.hero-slides').style.setProperty('--slide',current+1)}
 document.querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>change(Number(b.dataset.slide)));
 document.getElementById('hero-search').onsubmit=ev=>{ev.preventDefault();L.go(L.url('/machinery',{q:document.getElementById('quick-search').value.trim()}))};
 document.querySelectorAll('[data-service-img]').forEach(a=>{a.onmouseenter=a.onfocus=()=>{document.querySelector('.service-visual img').src=a.dataset.serviceImg}});
};
L.services=()=>{
 const srv=services(), key=L.params.get('item');
 return `<div class="wrap editorial">${L.crumb([['Home','/'],['Services']])}
 <h1>Services</h1><p class="lead">From the first inspection to preparing a machine for transport, tell us which part of the process you need help with.</p>
 <div class="service-index">${srv.map(v=>`<a href="#/services?item=${e(encodeURIComponent(v.id))}" ${v.id===key?'aria-current="true"':''}>${e(v.title)}${i('arrow-down',17)}</a>`).join('')}</div>
 ${srv.map((v,j)=>`<section class="srv-row" data-item="${e(v.id)}"><img src="${e(v.image||['assets/inspection.webp','assets/printing.webp','assets/engineering.webp','assets/service.webp'][j%4])}" alt="${e(v.title)}" loading="lazy"><div><h2>${e(v.title)}</h2>${paragraphs(v.description)}
 ${v.regions?`<div class="srv-area">${i('map-pin',19)}${e(v.regions)}</div>`:''}
 <a href="${e(serviceLink(v))}" class="line-link">Ask about this service ${i('arrow-right')}</a></div></section>`).join('')}
 ${callout('Have a service question?','Tell us where your equipment is and what support you need.','/contact?intent=general','Contact Us')}</div>`;
};
L.about=()=>{
 const s=L.db.site,imgs=s.aboutImages||[];
 return `<article class="wrap editorial about-full">${L.crumb([['Home','/'],['About Us']])}
 <h1>About Lihua</h1><p class="lead">${e(s.aboutIntro)}</p>
 ${imgs[0]?`<img class="about-wide" src="${e(imgs[0])}" alt="Printing equipment on the shop floor">`:''}
 <div class="about-text"><h2>${e(s.company)}</h2><div>${paragraphs(s.aboutBody)}${link('/machinery','Browse Machinery')}</div></div>
 ${imgs.length>1?`<h2>People &amp; equipment</h2><div class="about-gallery">${imgs.slice(1).map((src,j)=>`<button data-zoom="${j+1}" aria-label="Enlarge photo ${j+1}"><img loading="lazy" src="${e(src)}" alt="Print workshop and equipment, illustrative photo ${j+1}">${i('zoom-in',22)}</button>`).join('')}</div>
 <dialog id="photo-dialog"><button aria-label="Close photo" autofocus>${i('x',25)}</button><img alt="Production floor detail"></dialog>`:''}
 ${callout('Talk to our team','Ask about a machine, an inspection or a specific part.','/contact?intent=general','Contact Us')}</article>`;
};
L.bindAbout=()=>{
 const d=document.getElementById('photo-dialog');if(!d)return;
 document.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>{d.querySelector('img').src=L.db.site.aboutImages[b.dataset.zoom];d.showModal()});
 d.onclick=ev=>{if(ev.target===d||ev.target.closest('button'))d.close()};
};
L.missing=()=>`<div class="wrap absent"><b>404</b><h1>Page not found</h1><p>This page may have moved or the machine may no longer be listed.</p><div>${link('/machinery','Browse Machinery','btn')}${link('/','Back to Home')}</div></div>`;
})();
