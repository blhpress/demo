(() => {
  'use strict';
  const L=window.LH, key='lihua.demo.storage.1';
  let fallback, persist=true, toastTimer;
  try { localStorage.setItem('lhCheck','1'); localStorage.removeItem('lhCheck') } catch { persist=false }
  L.esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  L.icon=(name,size=20)=>'<svg aria-hidden="true" class="ic" width="'+Number(size)+'" height="'+Number(size)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(L.icons[name]||L.icons['arrow-right'])+'</svg>';
  L.today=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
  L.url=(path,q={})=>{const u=new URLSearchParams();Object.entries(q).forEach(([k,v])=>{if(v!==''&&v!=null)u.set(k,v)});return '#'+path+(u.size?'?'+u:'')};
  L.go=path=>{let h='#'+path.replace(/^#/,'');if(location.hash===h)L.refresh();else location.hash=h};
  L.toast=message=>{let el=document.querySelector('#toast');clearTimeout(toastTimer);el.textContent=message;el.hidden=false;toastTimer=setTimeout(()=>el.hidden=true,4000)};
  L.read=()=>JSON.parse((persist?localStorage.getItem(key):fallback)||'null')||L.seed();
  L.save=()=>{let raw=JSON.stringify(L.db);if(persist)localStorage.setItem(key,raw);else fallback=raw};
  L.reset=()=>{L.db=L.seed();L.save();try{sessionStorage.removeItem('lhDemo.staff')}catch{} L.go('/');L.toast('Demo restored')};
  L.persistent=persist;
  L.db=L.read();
  if(!persist||!localStorage.getItem(key))L.save();
  L.crumb=items=>'<nav aria-label="Breadcrumb" class="crumb">'+items.map(([t,p])=>p?'<a href="#'+L.esc(p)+'">'+L.esc(t)+'</a>':'<span>'+L.esc(t)+'</span>').join('<i>/</i>')+'</nav>';
  L.status=m=>'<span class="stock-tag '+L.esc(m.status)+'">'+({preview:'Internal preview',available:'Available',reserved:'Reserved',sold:'Sold'}[m.status]||'')+'</span>';
  L.pressSpecs=m=>{
    const {width,length,impressions}=m;
    if(m.type!=='offset')return {};
    return {
      sheet:+width>0 && +length>0 ? width+' × '+length+' mm' : '',
      count:/^\d+$/.test(impressions) && Number.isSafeInteger(+impressions) ? +impressions : null
    };
  };
  function pressSummary(m){
    const {sheet,count}=L.pressSpecs(m), parts=[];
    if(sheet)parts.push('<span>Max. '+L.esc(sheet)+'</span>');
    if(count!=null){
      const exact=count.toLocaleString('en-US')+' impressions';
      const short=count>=1e6 && count%10000===0 ? count/1e6+'M' : count.toLocaleString('en-US');
      parts.push('<span title="'+exact+'"><span class="sr">'+exact+'</span><span aria-hidden="true">'+short+' imp.</span></span>');
    }
    return parts.length?'<div class="card-press">'+parts.join('')+'</div>':'';
  }
  L.card=(m,showSpecs=false)=>{
    const e=L.esc,i=L.icon;
    const preview=m.status==='preview';
    const reference=preview?'':'<span>Ref. '+e(m.code)+'</span>';
    const secondary=m.colors?i('color-swatch',17)+e(m.colors)+' colors':
      m.type==='postpress'?i('stack',17)+'Postpress':e(m.size);
    return '<article class="machine-card"><a href="#/machinery/'+encodeURIComponent(m.code)+'"><div class="card-photo"><img loading="lazy" src="'+e(m.images[0])+'" alt="'+e(m.mediaMeta?.[0]?.alt||m.alts?.[0]||m.title)+'"></div>'+
    '<div class="card-inner"><div class="card-ref">'+L.status(m)+reference+'</div>'+
    '<h3>'+e(m.brand+' '+m.model)+'</h3>'+(showSpecs?pressSummary(m):'')+'<div class="card-spec"><span>'+i('calendar',17)+e(m.year)+'</span>'+(secondary?'<span>'+secondary+'</span>':'')+'<b>'+i('arrow-up-right',21)+'</b></div></div></a></article>';
  };
})();
