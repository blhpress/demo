(() => {
'use strict';
const L=window.LH, i=L.icon,e=L.esc, $=x=>document.querySelector(x);
const page=$('#page'),head=$('#header'),foot=$('#footer');
const urlNow=()=>location.hash||'#/';
let ctrl;
const guideGroups=[
 ['英文网站',[['/','首页'],['/machinery','设备目录'],['/machinery?type=offset','胶印机'],['/machinery?type=postpress','印后设备'],['/parts','配件咨询'],['/services','服务'],['/about','公司与团队'],['/contact?intent=general','联系我们'],['/contact?intent=find','委托找机'],['/privacy','隐私说明']]],
 ['库存与询价演示',[[ '/machinery/'+encodeURIComponent(L.showcase.code),'实机预览 · XL75-6+L'],['/machinery?q=XL106','同型号两台机器'],['/machinery/DEMO-A','在售 · 询价'],['/machinery/DEMO-B','预订 · 候补'],['/machinery/DEMO-C','已售 · 寻找同款'],['/machinery/LH-2606','印后设备详情'],['/contact?intent=service&service=Machine%20Inspection','验机服务咨询'],['/machinery?page=2','第二页'],['/machinery?q=XL106&from=2018','保留年份筛选'],['/machinery?q=DEMO-A&from=2018','无结果 · 转找机'],['/machinery?demo=loading','加载中'],['/machinery?demo=error','加载失败 · 重试'],['/machinery/NOT-FOUND','无效链接']]],
 ['中文管理后台',[['/admin','登录与工作台'],['/admin/machines','设备管理'],['/admin/inquiries','询盘与跟进'],['/admin/pages','网站内容'],['/admin/notices','内部通知'],['/admin/settings','站点设置'],['/admin/users','员工账号'],['/admin/logs','审计日志']]],
 ['后台操作示例',[['/admin/machines/new','新增设备'],['/admin/machines/stock-0','修改在售设备'],['/admin/machines/stock-17','查看已售设备'],['/admin/inquiries/LH-20261215-A9K2HR3L','询盘详情与跟进'],['/admin/inquiries?intent=waitlist','查找候补名单'],['/admin/inquiries?stage=closed','已关闭询盘'],['/admin/pages/home','首页与推荐顺序'],['/admin/pages/services','编辑服务'],['/admin/pages/about','编辑公司与现场图片'],['/admin/pages/parts','编辑配件说明'],['/admin/pages/privacy','编辑隐私说明与版本']]]
];
function guide(){
 return `<div lang="zh-CN" class="guide wrap">${L.crumb([['LIHUA','/'],['演示导航']])}
 <h1>利华外贸网站演示</h1><p>这里可以直达每类页面。随时点击网站底部的 Demo Guide 返回。</p>
 <div class="demo-notes"><b>试走一次询价</b><p>打开「在售 · 询价」，点击 Request a Quote，填入示例姓名、邮箱 buyer@example.com、所在地区和需求，勾选隐私说明后提交。记下回执号，在同一浏览器打开「询盘与跟进」，选择管理员或业务员查看。</p>
 <p>库存、图片、员工及联系方式仅供演示。仅填虚构信息。${L.persistent?'演示数据保存在当前浏览器中。':'当前浏览器限制本地存储，刷新后演示数据将丢失。'}切换身份不提供真实权限保护，通知和发信均为模拟。每 10 分钟最多成功提交 5 条，点击下方「还原演示数据」可清空本机测试记录。</p></div>
 ${guideGroups.map(([title,links])=>`<section><h2>${e(title)}</h2><div class="guide-links">${links.map(([path,t])=>`<a href="#${e(path)}">${e(t)}${i('arrow-up-right',17)}</a>`).join('')}</div></section>`).join('')}
 <section><h2>异常演示</h2><div class="guide-flags">${[['loadFail','设备目录加载失败，重试后恢复'],['writeFail','询盘首次提交失败，重试后恢复'],['notifyFail','保存询盘，但后台通知失败']].map(([k,t])=>`<label><input type="checkbox" data-flag="${k}" ${L.db.demo[k]?'checked':''}>${t}</label>`).join('')}</div></section>
 <section class="guide-reset"><button id="restore-demo" class="btn outline">${i('restore')}还原演示数据</button><a href="#/sources" class="line-link">查看图片及图标来源 ${i('arrow-right')}</a></section></div>`;
}
function credits(){
 return `<div class="wrap guide" lang="zh-CN">${L.crumb([['LIHUA','/'],['演示导航','/demo'],['素材来源']])}
 <h1>演示图片与图标来源</h1><p>XL75-6+L 的两张照片及参数由客户提供，仅限内部评审，库存状态未确认。其余照片取自下列公开网页，只供内部评估页面。各图权利归原作者或持有人所有，未核验商业授权。它们用于表示机型及行业场景，可能来自不同现场，不代表利华的设备、员工、库存或服务承诺。对外发布前请换成获授权的利华实拍。标志依所提供宣传材料作示意重绘。</p>
 <p><a href="https://www.youtube.com/watch?v=YhSYQb3DWNM" target="_blank" rel="noopener noreferrer">海德堡 XL 106 机型介绍</a> 由 HEIDELBERG 发布，仅供机型参考，需联网观看。图标采用 <a href="https://tabler.io/icons" target="_blank" rel="noopener noreferrer">Tabler Icons</a>，遵循 MIT 许可。</p>
 <div class="source-gallery">${L.credits.map(([file,t,url])=>`<a href="${e(url)}" target="_blank" rel="noopener"><img src="${e(file)}" loading="lazy" alt=""><span>${e(t)}<small>${e(new URL(url).hostname)} ${i('external-link',14)}</small></span></a>`).join('')}</div></div>`;
}
function bindGuide(){
 document.querySelectorAll('[data-flag]').forEach(b=>b.onchange=()=>{L.db=L.read();L.db.demo[b.dataset.flag]=b.checked;L.save();L.toast('演示设置已更新')});
 $('#restore-demo').onclick=()=>{if(confirm('还原后将清除本浏览器中新增的演示询盘、设备和内容改动。确定还原？'))L.reset()};
}
function render(redraw=false){
 ctrl?.abort(); ctrl=new AbortController();
 const previous=history.state||{},hp=urlNow().slice(1),cut=hp.indexOf('?');
 L.params=new URLSearchParams(cut<0?'':hp.slice(cut+1));
 L.path=(cut<0?hp:hp.slice(0,cut)).replace(/\/+$/,'')||'/';
 L.db=L.read();
 const adm=/^\/admin(?:\/|$)/.test(L.path);
 document.documentElement.lang=adm||['/demo','/sources'].includes(L.path)?'zh-CN':'en';
 document.body.className=adm?'admin-screen':'public-screen';
 head.innerHTML=adm?'':L.header();foot.innerHTML=adm?'':L.footer();
 const pages={'/':['Used Printing Machinery',L.home,L.bindHome],'/machinery':['Machinery',L.catalog,L.bindCatalog],'/services':['Services',L.services],'/about':['About Us',L.about,L.bindAbout],'/parts':['Spare Parts',L.parts,L.bindInquiry],'/contact':['Contact Us',L.contact,L.bindInquiry],'/privacy':['Privacy Notice',L.privacy],'/demo':['演示导航',guide,bindGuide],'/sources':['图片来源',credits]};
 let [title,tmpl,bind]=pages[L.path]||['Page Not Found',L.missing];
 if(/^\/machinery\/[^/]+$/.test(L.path)){
   let code=L.path.split('/').pop();
   try{code=decodeURIComponent(code)}catch{}
   const machine=L.buyerMachines(L.db).find(m=>m.published&&m.code===code);
   if(machine){title=machine.status==='preview'?machine.title:machine.title+' | '+machine.code;tmpl=()=>L.detail(machine);bind=L.bindCatalog}
 }
 if(adm){title='管理后台';tmpl=L.admin;bind=L.bindAdmin}
 document.title=title+' | LIHUA';
 page.innerHTML=tmpl(); if(!adm)L.bindHeader(ctrl.signal);
 if(!redraw)window.scrollTo(0,0);
 bind?.();
 const item=L.params.get('item');
 if(!redraw&&previous._pos&&previous._loc===urlNow())requestAnimationFrame(()=>window.scrollTo(0,previous._pos));
 else if(item&&L.path==='/services'){let el=Array.from(page.querySelectorAll('[data-item]')).find(s=>s.dataset.item===item);if(el)el.scrollIntoView({block:'start'})}
}
history.scrollRestoration='manual';
L.refresh=()=>render(true);
function remember(){try{history.replaceState({...history.state,_pos:scrollY,_loc:urlNow()},'')}catch{}}
document.addEventListener('click',ev=>{
 const a=ev.target.closest('a');if(!a)return;
 if(a.classList.contains('skip')){ev.preventDefault();page.focus();return}
 const href=a.getAttribute('href');
 if(!href?.startsWith('#/')||a.target)return;
 remember();
 if(href===urlNow()){ev.preventDefault();window.scrollTo(0,0)}
},true);
window.addEventListener('hashchange',()=>render(false));
window.addEventListener('pageshow',ev=>{if(ev.persisted&&L.path.startsWith('/admin'))L.refresh()});
render();
})();
