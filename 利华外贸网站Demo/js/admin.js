/* Offline workspace: account selection and notifications are local simulations. */
(() => {
'use strict';
const L = window.LH, esc = x => L.esc(String(x ?? '')), ic = name => L.icon(name,19);
const role = {admin:'管理员',editor:'内容编辑',sales:'业务员'},
  stock = {available:'在售',reserved:'预订',sold:'已售'},
  pub = {live:'已发布',draft:'草稿',off:'已下架'},
  kinds = {machine:'设备询盘',find:'找机询盘',parts:'配件询盘'},
  goals = {quote:'询价',waitlist:'候补',find:'找机',similar:'找相似',service:'服务咨询',general:'一般咨询',parts:'配件需求'},
  notice = {pending:'待发送',sent:'已发送',failed:'失败'},
  stage = {new:'新建',following:'跟进中',closed:'已关闭'},
  cats = {offset:'胶印机',postpress:'印后设备'},
  visitor = {available:'可搜索、推荐和询价',reserved:'进入目录，只接受候补',sold:'移出目录，保留原链接找相似设备'},
  menu = {home:['工作台','layout-dashboard'],inquiries:['询盘管理','inbox'],machines:['设备管理','box'],pages:['网站内容','files'],notices:['内部通知','bell'],settings:['站点设置','settings'],users:['员工账号','users'],logs:['审计日志','history']},
  cms = {home:'首页与推荐',services:'服务项目',about:'公司介绍',parts:'配件说明',privacy:'隐私说明'},
  sessionKey = 'lhDemo.staff';
let user, db, area, key, admin, editor, seller, el, session, media, working, version, draftPage;
let auth = '';
const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
const copy = obj => JSON.parse(JSON.stringify(obj));
const list = arr => Object.fromEntries(arr.map(x=>[x,x]));
const time = t => !t || isNaN(+new Date(t)) ? '—' : new Date(+new Date(t)+28800000).toISOString().slice(0,16).replace('T',' ');
const staff = id => db.users.find(u=>u.id===id);
const owner = id => staff(id)?.name || (id?'已停用':'未分派');
const stageOf = m => m.published?'live':m.offline?'off':'draft';
const tag = (map,id) => '<span class="atag '+({available:'agreen',sent:'agreen',live:'agreen',new:'ablue',reserved:'ayellow',following:'ayellow',failed:'ared',pending:'ayellow',on:'agreen'}[id]||'')+'">'+esc(map[id]||'未指定')+'</span>';
const opt = (map,v,blank='不限') => (blank!==false?'<option value="">'+esc(blank)+'</option>':'')+Object.entries(map).map(([k,t])=>'<option value="'+esc(k)+'"'+(String(v)===k?' selected':'')+'>'+esc(t)+'</option>').join('');
const action = (id,label,arg='',cl='',icon='')=>'<button type="button" class="'+cl+'" data-act="'+id+'" data-value="'+esc(arg)+'">'+(icon?ic(icon):'')+label+'</button>';
const link = (path,label,cl='alink',icon='')=>'<a class="abtn '+cl+'" href="#/admin'+path+'">'+(icon?ic(icon):'')+label+'</a>';
const site = (path,label,cl='')=>'<a class="abtn '+cl+'" href="#'+esc(path)+'" target="_blank" rel="noopener">'+esc(label)+ic('external-link')+'</a>';
const post = (label,op='',cl='apri')=>'<button type="submit" class="'+cl+'" value="'+op+'">'+label+'</button>';
const small = t=>'<small>'+esc(t)+'</small>';
const row = s=>'<div class="arow">'+s+'</div>';
const pad = s=>'<div class="apad">'+s+'</div>';
const pair = (a,b)=>'<div class="apair"><div class="astack">'+a+'</div><div class="astack">'+b+'</div></div>';
const grid = s=>'<div class="agrid">'+s+'</div>';
const panel = (title,body,more='',wrap=true)=>'<section class="acard">'+(title?'<div class="atitle"><h2>'+title+'</h2>'+more+'</div>':'')+(wrap?pad(body):body)+'</section>';
const title = (name,sub='',buttons='')=>'<div class="ahead"><div><h1>'+esc(name)+'</h1>'+(sub?small(sub):'')+'</div>'+row(buttons)+'</div>';
const empty = t=>'<div class="aempty">'+esc(t)+'</div>';
const info = t=>'<div class="anote">'+esc(t)+'</div>';
const errors = '<div class="aerrors" tabindex="-1" hidden></div>';
const field = (name,label,v='',type='text',attrs='',full=false)=>'<label class="afield'+(full?' afull':'')+'"><span>'+esc(label)+'</span>'+(type==='area'?'<textarea rows="4" name="'+name+'" '+attrs+'>'+esc(v)+'</textarea>':'<input type="'+type+'" name="'+name+'" value="'+esc(v)+'" '+attrs+'>')+'</label>';
const sel = (name,label,map,v='',blank='请选择',attrs='')=>'<label class="afield"><span>'+esc(label)+'</span><select name="'+name+'" '+attrs+'>'+opt(map,v,blank)+'</select></label>';
const check = (name,label,v=false)=>'<label class="acheck"><input type="checkbox" name="'+name+'" '+(v?'checked':'')+'>'+esc(label)+'</label>';
const thumb = src=>src?'<img class="athumb" src="'+esc(src)+'" alt="">':'<div class="athumb"></div>';
const table = (heads,rows)=>'<div class="atable"><table><thead><tr>'+heads.split('|').map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const tr = cells=>'<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';
const kv = items=>'<dl class="akv">'+items.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v==null||v===''?'—':v)+'</dd>').join('')+'</dl>';
const pre = t=>'<div class="apre">'+esc(t)+'</div>';
const data = form=>Object.fromEntries(Array.from(new FormData(form),([k,v])=>[k,typeof v==='string'?v.trim():v]));
const flag = (f,msg,name)=>{const box=f.querySelector('.aerrors')||el.querySelector('.aerrors');if(!box)return L.toast(msg);box.hidden=false;box.innerText=msg;box.scrollIntoView({block:'center'});(f.elements?.namedItem(name)||box).focus({preventScroll:true});};
const path = part=>'/admin'+part;
const go = part=>L.go(path(part));
const get = k=>L.params.get(k)||'';
const toList = a=>link('/'+a+(L.params.toString()?'?'+esc(L.params.toString()):''),'返回列表','alink','arrow-left');
const toItem = (a,id,t,cl='alink')=>link('/'+a+'/'+encodeURIComponent(id)+(L.params.toString()?'?'+esc(L.params.toString()):''),esc(t),cl);
const sortQ = ()=>[...db.inquiries].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
function audit(action,object,result='成功'){
  db.logs.unshift({at:now(),staff:user?.name||'演示系统',action,object,result});
}
function persist(msg,redirect){
  try{L.save()}catch{L.db=db=L.read();L.toast('本地空间不足，未保存。请缩小图片后重试。');return false}
  if(redirect===undefined)L.refresh();else go(redirect);
  L.toast(msg);return true;
}
function allow(section){
  return section==='home'||section==='machines'||(section==='pages'&&editor)||(['inquiries','notices'].includes(section)&&seller)||(admin&&!!menu[section]);
}
function readSession(){
  try{return JSON.parse(sessionStorage.getItem(sessionKey)||'null')}catch{return auth?JSON.parse(auth):null}
}
function writeSession(s){
  auth=s?JSON.stringify(s):'';try{if(s)sessionStorage.setItem(sessionKey,auth);else sessionStorage.removeItem(sessionKey)}catch{}
}
function valid(s,u){return u?.enabled&&s&&s.id===u.id&&s.role===u.role&&s.rev===(u.rev||0)&&Date.now()-s.at<43200000&&Date.now()-s.last<1800000}
function current(){
  const fresh=L.read(),s=readSession(),u=fresh.users.find(x=>x.id===user.id);
  if(!valid(s,u)||u.role!==user.role||!allow(area)){L.refresh();L.toast('身份已变更，请重新进入后台。');return false}
  s.last=Date.now();writeSession(s);db=L.db=fresh;user=u;return true;
}
function login(){
  const people=db.users.filter(u=>u.enabled);
  return '<div class="alogin"><div class="alogincard"><div class="aloginhead">'+brand()+'<h1>进入管理后台</h1><p>选择一个演示身份，查看对应的工作内容。</p></div><div class="apad astack">'+people.map(u=>action('enter','<span class="aavatar">'+esc(u.name[0])+'</span><span><b>'+role[u.role]+' · '+esc(u.name)+'</b>'+small({admin:'全部业务、站点配置与人员权限',editor:'管理设备、图片及英文网站内容',sales:'跟进询盘、查阅设备与通知状态'}[u.role])+'</span>'+ic('chevron-right'),u.id,'aloginbtn')).join('')+small('仅供本机演示，无需密码。使用虚构资料，不发送真实邮件。')+'<div class="asplit"><a href="#/">返回英文网站</a><a href="#/demo">演示指南</a></div></div></div></div>';
}
function brand(){return '<div class="abrand">'+ic('printer')+'<div>利华印刷设备<small>LIHUA MACHINERY</small></div></div>'}
function shell(content){
  const groups=[['业务中心',['home','inquiries','machines']],['网站管理',['pages','notices','settings']],['系统管理',['users','logs']]];
  const nav=groups.map(([name,arr])=>{const items=arr.filter(allow);return !items.length?'':'<div class="anavtitle">'+name+'</div>'+items.map(a=>{
    let count=a==='inquiries'?db.inquiries.filter(q=>q.stage==='new').length:a==='notices'?db.inquiries.filter(q=>q.notice==='failed').length:0;
    return link(a==='home'?'':'/'+a,menu[a][0]+(count?'<em>'+count+'</em>':''),'anav'+(a===area?' on':''),menu[a][1]);
  }).join('')}).join('');
  return '<div class="ashell"><div class="ascrim" data-act="menu"></div><div class="aside">'+brand()+nav+'<div class="afoot">本地演示环境 · 北京时间</div></div><div class="amain"><div class="atop">'+row(action('menu','<span class="asr">展开菜单</span>','','amobile','menu')+'<span class="adesk amut">管理后台　/　'+(menu[area]?.[0]||'访问受限')+'</span>')+row('<a class="abtn alink" href="#/demo">'+ic('book')+'<span class="adesk">演示指南</span></a>'+site('/','英文网站','alink')+'<span class="aavatar adesk">'+esc(user.name[0])+'</span><span class="adesk">'+esc(user.name)+' · '+role[user.role]+'</span>'+action('logout','切换身份','','asm','logout'))+'</div><div class="awrap">'+content+'</div></div></div>';
}
function stats(tuples){return '<div class="astats">'+tuples.map(([name,count,url,i])=>link(url,name+'<b>'+count+'</b>','ametric',i)).join('')+'</div>'}
function home(){
  const mm=db.machines,qs=sortQ(),mn=(filter)=>mm.filter(filter).length;
  const ms=Object.keys(stock).map(k=>[stock[k]+'设备',mn(m=>m.status===k&&m.published),'/machines?pub=live&status='+k,'box']);
  const units=[...ms,['草稿设备',mn(m=>stageOf(m)==='draft'),'/machines?pub=draft','files']];
  const qstats=[['新建询盘',qs.filter(q=>q.stage==='new').length,'/inquiries?stage=new','inbox'],['跟进中',qs.filter(q=>q.stage==='following').length,'/inquiries?stage=following','clock'],ms[0],['通知失败',qs.filter(q=>q.notice==='failed').length,'/notices?notice=failed','bell']];
  const inventory=panel('库存概况',units.map(([n,count,url])=>'<div class="aentry"><div class="asplit">'+link(url,n)+'<b>'+count+' 台</b></div><div class="ameter"><span style="width:'+100*count/Math.max(1,mm.length)+'%"></span></div></div>').join(''),link('/machines','全部设备'));
  const quick=panel('常用操作','<div class="agrid aquick">'+(editor?link('/machines/new','新增设备','','plus')+link('/pages','编辑内容','','files'):'')+(seller?link('/inquiries?owner=none','待分派','','inbox')+link('/inquiries?intent=waitlist','候补查询','','clock'):'')+'</div>');
  const recent=seller?panel('最新询盘',qs.length?table('询盘号 / 提交时间|业务类型|地区|进度',qs.slice(0,7).map(q=>tr([toItem('inquiries',q.id,q.id)+small(time(q.createdAt)),goals[q.intent]||kinds[q.type],esc(q.country||'—'),tag(stage,q.stage)]))):empty('暂无询盘'),link('/inquiries','查看全部','alink','arrow-right'),false):panel('最近更新的设备',machineTable([...mm].sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt)).slice(0,6),true),'',false);
  return title('工作台',L.today()+'　'+user.name+'，欢迎回来。',editor?link('/machines/new','新增设备','apri','plus'):link('/inquiries','处理询盘','apri','inbox'))+stats(seller?qstats:units)+pair(recent,quick+inventory);
}
function filters(fields){return '<form class="abar" data-form="filter">'+fields+post('查询')+link('/'+area,'清空','alink')+'</form>'}
function paged(items,view){
  const total=Math.max(1,Math.ceil(items.length/20)),p=Math.min(total,Math.max(1,parseInt(get('page'),10)||1));
  return !items.length?empty('没有符合条件的记录'):view(items.slice((p-1)*20,p*20))+'<div class="apage">'+small('共 '+items.length+' 条 · 每页 20 条')+(p>1?action('page','上一页',p-1,'asm'):'')+p+' / '+total+(p<total?action('page','下一页',p+1,'asm'):'')+'</div>';
}
function machineTable(items,recent=false){
  return table('图片|品牌 / 型号|编号 / 年份|发布状态|库存'+(recent?'':'|最后修改|操作'),items.map(m=>tr([thumb(m.images?.[0]),toItem('machines',m.id,m.brand||'未命名')+small(m.model||'未填写'),esc(m.code||'—')+small(m.year||'—'),tag(pub,stageOf(m))+(m.pending?small('有修改稿'):''),tag(stock,m.status),...(recent?[]:[esc(m.updatedBy||'—')+small(time(m.updatedAt)),toItem('machines',m.id,editor?'编辑':'查看')+(m.published&&editor?action('off','下架',m.id,'asm adanger'):'')])])));
}
function machineList(){
  const term=get('q').toLowerCase().replace(/\s/g,'');
  const items=db.machines.filter(m=>(!get('pub')||stageOf(m)===get('pub'))&&(!get('status')||m.status===get('status'))&&[m.code,m.model,m.brand].some(t=>String(t||'').toLowerCase().replace(/\s/g,'').includes(term))).sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt));
  return title('设备管理',editor?'逐台维护设备资料、发布状态与库存。':'业务员可查阅设备，无编辑权限。',editor?link('/machines/new','新增设备','apri','plus'):'')+panel('',filters(field('q','编号、型号或品牌',get('q'),'search')+sel('pub','发布状态',pub,get('pub'),'全部')+sel('status','库存状态',stock,get('status'),'全部'))+paged(items,machineTable),'',false);
}
function previewMachine(m){
  return '<div class="astack">'+title(m.title||[m.brand,m.model].join(' ')||'设备预览',m.code||'无编号')+row(tag(stock,m.status)+small(visitor[m.status]||''))+(m.images?.length?'<div class="apics">'+m.images.map(src=>'<img src="'+esc(src)+'" alt="">').join('')+'</div>':'')+kv([['类别',cats[m.type]],['品牌',m.brand],['型号',m.model],['年份',m.year],...(m.type==='offset'?[['色数',m.colors],['最大纸张',m.width&&m.length?m.width+' × '+m.length+' mm':''],['累计印数',m.impressions?.toLocaleString('en-US')],...['perfecting','coating','uv'].map((k,i)=>[['翻转','上光','UV'][i],m[k]==null?'':m[k]?'Yes':'No'])]:[]),['国家或地区',m.country],...L.purchaseFields.map(([k,,label])=>[label,m[k]]),['视频',m.video]])+pre(m.description)+'</div>';
}

function machine(){
  const orig=db.machines.find(m=>m.id===key);
  if(!orig&&(key!=='new'||!editor))return toList('machines')+empty('无对应设备或访问权限。');
  if(!editor)return toList('machines')+panel('设备资料',previewMachine(orig),tag(pub,stageOf(orig)));
  working=orig||{id:uid(),images:[],status:'available',type:'offset'};
  version=orig?.rev||0;
  const m=working.pending||working;
  media=(m.images||[]).map((src,i)=>({src,alt:m.mediaMeta?.[i]?.alt??m.alts?.[i]??'',source:m.mediaMeta?.[i]?.source||'演示素材',ok:m.mediaMeta?.[i]?.ok??true}));
  const brands=[...new Set([...L.brands,...(db.extraBrands||[]),...db.machines.map(m=>m.brand).filter(Boolean)])];
  const basic=grid(field('code','公开编号 *',m.code,'text',working.published||working.codeLocked?'readonly':'placeholder="例如 LH-2026-018"')+sel('type','设备类别 *',cats,m.type,false)+sel('brand','品牌 *',{...list(brands),'__new__':'＋ 新增品牌'},m.brand)+field('model','设备型号 *',m.model,'text','maxlength="100"')+'<div id="aNewBrand" hidden>'+field('newBrand','新增英文品牌',null,'text','maxlength="60"')+'</div>'+field('title','英文标题 *',m.title,'text','maxlength="160"',true)+field('year','出厂年份 *',m.year==='Unknown'?'':m.year,'text','inputmode="numeric" placeholder="1900 – '+L.today().slice(0,4)+'" '+(m.year==='Unknown'?'disabled':''))+'<div style="align-self:end">'+check('unknown','年份未知（Unknown）',m.year==='Unknown')+'</div>'+sel('country','国家或地区',list(L.countries),m.country,'不公开'));
  const param='<div id="aParam" '+(m.type==='postpress'?'hidden':'')+'>'+panel('胶印机参数',grid(['colors','impressions','width','length'].map((k,i)=>field(k,['色数','累计印数（印次）','最大纸张宽（mm）','最大纸张长（mm）'][i],m[k],'text','inputmode="numeric"')).join('')+['perfecting','coating','uv'].map((k,i)=>sel(k,['翻转','上光','UV'][i],{true:'是',false:'否'},m[k],'未知')).join('')))+'</div>';
  const purchase=panel('验机与交付',small('使用英文填写已确认的信息。留空或设备已售时不在详情页展示。')+
    grid(L.purchaseFields.map(([k,,label])=>field(k,label,m[k],'text','maxlength="100"')).join('')));
  const assets=panel('设备图片与视频','<div class="astack">'+small('首图为封面。支持 JPEG、PNG、WebP，单张不超过 10 MiB，可上传 20 张。')+'<div id="amedia">'+mediaGrid()+'</div>'+field('upload','添加实拍图片 *','','file','accept="image/jpeg,image/png,image/webp" multiple')+action('sample','使用一张演示图片','','','photo')+field('video','视频链接（YouTube / Vimeo）',m.video,'url','placeholder="https://"')+'</div>');
  const pubInfo='<div class="astack">'+row(tag(pub,stageOf(working))+(working.pending?small('修改稿尚未发布'):''))+sel('status','库存状态 *',stock,m.status,false,working.status==='sold'&&!admin?'disabled':'')+'<div id="aeffect">'+info(visitor[m.status])+'</div><div id="areason" hidden>'+field('reason','更正已售状态的原因 *','','area','maxlength="500"')+'</div>'+post(working.published?'发布修改':working.offline?'重新发布':'发布设备','publish')+post('保存草稿','draft','')+action('preview','预览设备','','','eye')+(working.published?site('/machinery/'+working.code,'查看公开页面')+action('off','下架设备',working.id,'adanger'):'')+small('星号为发布必填项。草稿不会更改网站当前展示。')+'</div>';
  return toList('machines')+title(orig?m.code||'编辑设备':'新增设备',orig?'最后修改于 '+time(orig.updatedAt):'首次发布后，公开编号将锁定。')+'<form class="astack" data-form="machine" novalidate>'+errors+pair(panel('基本资料',basic)+param+purchase+panel('配置与机况',field('description','英文说明',m.description,'area','maxlength="5000" placeholder="可填写配置、速度、尺寸、保养情况等"'))+assets,panel('发布与库存',pubInfo))+row(post('保存草稿','draft','')+post('预览设备','show','')+post('确认发布','publish'))+'</form>';
}
function mediaGrid(){
  return media.map((m,i)=>'<div class="amedia">'+thumb(m.src)+'<div class="astack">'+row((i===0?tag({live:'封面'},'live'):action('cover','设为封面',i,'asm'))+(i>1?action('back','前移',i,'asm'):'')+(i>0&&i<media.length-1?action('next','后移',i,'asm'):'')+action('remove','移除',i,'asm adanger'))+grid(field('source'+i,'素材来源',m.source)+field('alt'+i,'英文替代文字',m.alt))+check('auth'+i,'已获得展示授权',m.ok)+'</div></div>').join('')||empty('尚未添加图片');
}
function readMedia(){
  media.forEach((m,i)=>{m.source=el.querySelector('[name="source'+i+'"]').value.trim();m.ok=el.querySelector('[name="auth'+i+'"]').checked;m.alt=el.querySelector('[name="alt'+i+'"]').value.trim()});
}
function showMedia(){el.querySelector('#amedia').innerHTML=mediaGrid()}
async function shrink(f){
  if(f.size>10485760)throw Error('单张图片不能超过 10 MiB。');
  const b=new Uint8Array(await f.slice(0,12).arrayBuffer());
  if(!(b[0]===255&&b[1]===216&&b[2]===255||b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71||String.fromCharCode(...b.slice(0,4),...b.slice(8,12))==='RIFFWEBP'))throw Error('仅支持有效的 JPEG、PNG、WebP 图片。');
  const img=new Image(),url=URL.createObjectURL(f);
  try{
    img.src=url;await img.decode();
    if(!img.naturalWidth||!img.naturalHeight)throw Error();
    const scale=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight)),cv=document.createElement('canvas');
    cv.width=Math.max(1,Math.round(img.naturalWidth*scale));cv.height=Math.max(1,Math.round(img.naturalHeight*scale));
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
    return cv.toDataURL('image/webp',.76);
  }catch{throw Error('图片无法读取，请更换文件。')}finally{URL.revokeObjectURL(url)}
}
function modelData(f){
  readMedia();
  const a=data(f),brand=a.brand==='__new__'?a.newBrand:a.brand;
  const m={id:working.id,code:a.code.replace(/\s/g,'').toUpperCase(),title:a.title,model:a.model,type:a.type,brand:/^kba$/i.test(brand)?'Koenig & Bauer':brand,year:a.unknown?'Unknown':a.year,country:a.country,description:a.description,status:a.status||working.status,video:a.video,images:media.map(m=>m.src),mediaMeta:media.map(({source,ok,alt})=>({source,ok,alt}))};
  for(const [k] of L.purchaseFields)m[k]=a[k];
  for(const k of ['colors','impressions','width','length'])m[k]=m.type==='offset'&&a[k]!==''?a[k]:null;
  for(const k of ['perfecting','coating','uv'])m[k]=m.type==='offset'&&a[k]!==''?a[k]==='true':null;
  return m;
}
function videoOK(v){
  if(!v)return true;
  try{const url=new URL(v);return url.protocol==='https:'&&!url.username&&!url.password&&(/^((www|m)\.)?youtube\.com$/.test(url.hostname)&&(url.pathname==='/watch'&&/^[\w-]+$/.test(url.searchParams.get('v')||'')||/^\/(shorts|embed|live)\/[\w-]+/.test(url.pathname))||url.hostname==='youtu.be'&&/^\/[\w-]+/.test(url.pathname)||/^((www|player)\.)?vimeo\.com$/.test(url.hostname)&&/^\/(video\/)?\d+/.test(url.pathname))}catch{return false}
}
function saveMachine(f,mode){
  if(!editor||!working||!current())return;
  const idx=db.machines.findIndex(x=>x.id===working.id),prev=db.machines[idx];
  if((prev?.rev||0)!==version)return flag(f,'设备已在其他窗口修改，请重新载入后核对最新记录。');
  const m=modelData(f),a=data(f),bad=[];
  const error=(key,t)=>bad.push([key,t]);
  const brandList=[...L.brands,...(db.extraBrands||[]),...db.machines.map(m=>m.brand).filter(Boolean)];
  if(a.brand==='__new__'&&brandList.some(b=>b.toLowerCase()===m.brand.toLowerCase()))error('brand','品牌已存在，请直接从列表选择。');
  if((prev?.codeLocked||prev?.published)&&prev.code!==m.code)error('code','首次发布后编号不可更改。');
  if(m.code&&db.machines.some(x=>x.id!==m.id&&x.code?.toUpperCase()===m.code))error('code','此公开编号已被占用。');
  if(!videoOK(m.video))error('video','请填写有效的 YouTube 或 Vimeo HTTPS 视频地址。');
  if(prev?.status==='sold'&&m.status!=='sold'&&(!admin||!a.reason))error('reason','只有管理员填写更正原因后才能调整已售设备。');
  if(mode==='publish'){
    if(!/^[A-Z0-9][A-Z0-9-]{1,30}[A-Z0-9]$/.test(m.code))error('code','编号为 3–32 位字母、数字或连字符，首尾不能用连字符。');
    for(const [k,title,n] of [['brand','品牌',60],['model','型号',100],['title','英文标题',160]])if(!m[k]||[...m[k]].length>n)error(k,'请填写'+title+'，最多 '+n+' 字符。');
    if(m.year!=='Unknown'&&(!/^\d{4}$/.test(m.year)||+m.year<1900||+m.year>+L.today().slice(0,4)))error('year','请填写 1900 年至今年的年份，或勾选未知。');
    if(!m.images.length||m.images.length>20)error('upload','请添加 1–20 张设备图片。');
    media.forEach((v,i)=>{if(!v.ok||!v.source)error('source'+i,'第 '+(i+1)+' 张图片还需填写来源并确认授权。')});
    if(!!m.width!==!!m.length)error('width','最大纸张宽和长须成对填写。');
    for(const [k,name,min,max] of [['colors','色数',1,20],['impressions','累计印数',0],['width','纸张宽',1],['length','纸张长',1]]){
      if(m[k]!==null&&(!/^\d+$/.test(m[k])||!Number.isSafeInteger(+m[k])||+m[k]<min||+m[k]>max))error(k,name+(max?'应为 1–20 的整数。':min?'应为正整数。':'应为非负整数。'));
    }
  }
  if(bad.length)return flag(f,bad.map(x=>x[1]).join('\n'),bad[0][0]);
  if(mode==='publish'&&prev?.status!==m.status&&prev?.published&&!confirm('将改为“'+stock[m.status]+'”，'+visitor[m.status]+'。确认发布？'))return;
  if(a.brand==='__new__'&&m.brand)(db.extraBrands??=[]).push(m.brand);
  for(const k of ['year','colors','impressions','width','length'])if(m[k]!=null&&/^\d+$/.test(m[k]))m[k]=+m[k];
  const meta={updatedAt:now(),updatedBy:user.name,rev:version+1};
  let out={...prev,...m,...meta,pending:null};
  if(mode==='publish'){
    out.alts=m.mediaMeta.map((img,i)=>img.alt||m.title+' '+(i+1));
    out.published=true;out.offline=false;out.codeLocked=true;out.publishedAt=prev?.published?prev.publishedAt:now();
    if(m.status!=='available')db.featured=db.featured.filter(x=>x!==m.code);
    if(prev?.status==='sold'&&m.status!=='sold')out.correction={reason:a.reason,by:user.id,at:now()};
  }else if(prev?.published)out={...prev,...meta,pending:m};
  else{out.published=false;if(prev?.status==='sold'&&m.status!=='sold')out.correction={reason:a.reason,by:user.id,at:now()}}
  if(idx===-1)db.machines.unshift(out);else db.machines[idx]=out;
  audit(mode==='publish'?'发布设备':'保存设备草稿',m.code||m.id,stock[m.status]);
  persist(mode==='publish'?'设备已发布':'草稿已保存',key==='new'?'/machines/'+m.id:undefined);
}
function offline(id){
  if(!editor||!current())return;
  const m=db.machines.find(x=>x.id===id);
  if(!m?.published||!confirm('确认下架 '+m.code+'？公开链接将失效，历史询盘仍保留。'))return;
  Object.assign(m,{published:false,offline:true,codeLocked:true,updatedAt:now(),updatedBy:user.name,rev:(m.rev||0)+1});
  db.featured=db.featured.filter(c=>c!==m.code);audit('下架设备',m.code);persist('已下架，公开页面不可再访问。');
}
function inquiryList(){
  const k=get('q').trim().toUpperCase();
  const match=sortQ().filter(q=>[q.code,q.id,q.snapshot?.code].some(c=>(c||'').toUpperCase().includes(k))&&['type','stage','intent','owner'].every(x=>!get(x)||(x==='owner'&&!q.owner?'none':q[x])===get(x))&&(!get('from')||time(q.createdAt).slice(0,10)>=get('from'))&&(!get('to')||time(q.createdAt).slice(0,10)<=get('to')));
  const people=Object.fromEntries(db.users.filter(u=>u.role!=='editor').map(u=>[u.id,u.name]));
  const fx=field('q','询盘号或设备编号',get('q'),'search')+sel('type','询盘类型',kinds,get('type'),'全部')+sel('intent','具体意图',goals,get('intent'),'全部')+sel('stage','业务进度',stage,get('stage'),'全部')+sel('owner','负责人',{none:'未分派',...people},get('owner'),'全部')+field('from','起始日期',get('from'),'date')+field('to','结束日期',get('to'),'date');
  return title('询盘管理','按提交时间倒序显示。分派与内部跟进不会向买家发送消息。')+panel('',filters(fx)+paged(match,items=>table('询盘号 / 提交时间|类型 / 意图|设备编号|国家或地区|负责人|业务进度|内部通知|操作',items.map(q=>tr([toItem('inquiries',q.id,q.id)+small(time(q.createdAt)),kinds[q.type]+small(goals[q.intent]),esc(q.code||q.snapshot?.code||'—'),esc(q.country||'—'),esc(owner(q.owner)),tag(stage,q.stage),tag(notice,q.notice),toItem('inquiries',q.id,'查看','asm')])))),'',false);
}
function inquiry(){
  const q=db.inquiries.find(x=>x.id===key);
  if(!q)return toList('inquiries')+empty('未找到该询盘');
  version=q.rev||0;
  const m=L.buyerMachines(db).find(m=>q.snapshot?.id?m.id===q.snapshot.id:q.code&&q.code===m.code);
  const snap=q.snapshot,detail=panel('原始需求','<div class="astack">'+kv([['询盘类型',kinds[q.type]+' · '+goals[q.intent]],['提交时间',time(q.createdAt)],['隐私同意',time(q.consentAt)+'　版本 '+(q.privacyVersion||'—')],...(q.type==='parts'?[['适配品牌 / 机型',q.partModel],['零件号',q.partNumber]]:[])])+pre(q.message||'内容已清理')+'</div>',tag(stage,q.stage));
  const currentM=m?.status==='preview'?esc(m.title+' · 内部预览'):m?esc([m.brand,m.model,pub[stageOf(m)],stock[m.status]].join(' · ')):'已无关联设备';
  const snapshot=snap||q.code?panel('设备快照',kv([['询问时编号',snap?.status==='preview'?'':snap?.code||q.code],['当时机型',[snap?.brand,snap?.model].filter(Boolean).join(' ')],['当时库存',stock[snap?.status]]])+'<div class="anote">当前记录　'+currentM+'</div>',m?.status==='preview'?site('/machinery/'+encodeURIComponent(m.code),'查看样机'):m?link('/machines/'+m.id,'查看设备'):''):'';
  const contacts=panel('买家信息',kv([['姓名',q.name],['公司',q.company],['国家或地区',q.country],['电子邮箱',q.email],['WhatsApp',q.whatsapp]])+row((q.email?'<a class="abtn asm" href="mailto:'+esc(q.email)+'">写邮件</a>':'')+(q.whatsapp?'<a class="abtn asm" href="https://wa.me/'+q.whatsapp.replace(/\D/g,'')+'" rel="noopener" target="_blank">WhatsApp</a>':'')));
  const people=Object.fromEntries(db.users.filter(u=>u.enabled&&u.role!=='editor').map(u=>[u.id,u.name]));
  const assign=q.anonymous?'':admin?'<form class="astack" data-form="assign">'+sel('owner','分配给',people,q.owner,'未分派')+post(q.owner?'确认转交':'确认分派')+'</form>':!q.owner?action('claim','认领询盘','','apri'):'';
  const side=panel('处理信息',kv([['负责人',owner(q.owner)],['内部通知',notice[q.notice]],['关闭时间',time(q.closedAt)]])+assign);
  const can=(admin||q.owner===user.id)&&!q.anonymous;
  const closed=q.stage==='closed';
  const follow=can?panel(closed?'重新打开':'追加跟进','<form data-form="follow" class="astack">'+errors+field('note',closed?'重开原因 *':'跟进备注（仅内部可见）','','area','maxlength="2000"')+(closed?post('重新打开','reopen'):post('保存跟进','follow')+sel('why','关闭原因（仅关闭时填写）',list(['成交','无匹配','无回复','重复','其他']))+post('关闭询盘','close','adanger'))+'</form>'):info(q.anonymous?'该记录已经匿名化。':'仅负责人和管理员可以跟进、关闭或重开。');
  const trail=panel('跟进时间线',[...(q.history||[]),{at:q.createdAt,action:'收到询盘',staff:'网站',stage:'new'}].map(h=>'<div class="aevent"><div class="asplit"><b>'+esc(h.action)+'</b>'+small(time(h.at))+'</div>'+small((h.staff||'系统')+'　·　'+(stage[h.stage]||''))+(h.note?pre(h.note):'')+'</div>').join(''));
  return toList('inquiries')+title(q.id,'询盘详情 · '+goals[q.intent])+pair(detail+snapshot+follow+trail,side+contacts);
}
function updateInquiry(op,f,mode){
  if(!seller||!current())return;
  const q=db.inquiries.find(x=>x.id===key),a=f?data(f):{};
  if(!q||q.anonymous||(q.rev||0)!==version){L.refresh();return L.toast('记录已更新，当前负责人为 '+owner(q?.owner)+'。')}
  let label,note='';
  if(op==='claim'&&!q.owner){q.owner=user.id;label='认领询盘'}
  else if(op==='assign'&&admin){
    if(a.owner&&(!staff(a.owner)?.enabled||staff(a.owner).role==='editor'))return L.toast('此人无法分派。');
    if(q.owner===a.owner)return L.toast('请选择其他负责人。');
    q.owner=a.owner;label='分派至 '+owner(q.owner);
  }else if(op==='follow'&&(admin||q.owner===user.id)){
    note=a.note;
    if(mode==='close'&&q.stage!=='closed'){
      if(!a.why)return flag(f,'请选择关闭原因。','why');
      if(a.why==='其他'&&!note)return flag(f,'选择其他原因时需要填写说明。','note');
      q.closedAt=now();q.stage='closed';q.reason=a.why;label='关闭 · '+a.why;
    }else{
      if(!note||[...note].length>2000)return flag(f,'请填写 1–2000 字'+(mode==='reopen'?'重开原因。':'跟进备注。'),'note');
      if(mode==='reopen'&&q.stage==='closed'){q.closedAt=null;q.reason='';label='重新打开'}
      else if(mode==='follow'&&q.stage!=='closed')label='追加跟进';else return;
      q.stage='following';
    }
  }else return;
  (q.history??=[]).unshift({staff:user.name,at:now(),action:label,stage:q.stage,note});
  q.rev=version+1;audit(label,q.id);persist('询盘已更新');
}

function popup(title,body){
  const d=el.querySelector('dialog');d.innerHTML='<div class="atitle"><h2>'+esc(title)+'</h2>'+action('dismiss','关闭','','asm','x')+'</div>'+pad(body);d.showModal();
}
function cmsState(){
  const s=db.site;
  return {home:{heroTitle:s.heroTitle,heroText:s.heroText,heroImage:s.heroImage,aboutIntro:s.aboutIntro,featured:db.featured},about:{aboutBody:s.aboutBody,aboutImages:s.aboutImages||[]},parts:{partsIntro:s.partsIntro},privacy:{privacy:s.privacy},services:{services:db.services}}[draftPage];
}
function content(){
  draftPage=Object.hasOwn(cms,key)?key:'home';
  const page=db.content?.[draftPage]||{};
  version=page.rev||0;
  working=copy(page.draft||cmsState());
  const tabs=row(Object.entries(cms).map(([k,t])=>link('/pages/'+k,t+(db.content?.[k]?.draft?' · 草稿':''),k===draftPage?'apri':'')).join(''));
  const history=(db.privacyArchive||[]).map((v,i)=>'<div class="aentry">'+action('oldprivacy','版本 '+esc(v.privacyVersion)+'　'+esc(v.privacyDate),i,'alink')+'</div>').join('');
  const revision=draftPage==='privacy'?panel('隐私版本','<p>当前版本 '+esc(db.site.privacyVersion)+' · '+esc(db.site.privacyDate)+'</p>'+small('发布时自动生成新版本，原文保留在历史中。')+history):'';
  return title('网站内容','以英文录入，在后台预览，发布后同步到前台。')+tabs+'<form class="astack" data-form="cms" novalidate>'+errors+pair('<div class="astack" id="acms">'+cmsFields()+'</div>',panel('发布管理','<div class="astack">'+tag(pub,page.draft?'draft':'live')+small(page.updatedAt?'上次保存 '+time(page.updatedAt)+' · '+page.updatedBy:'当前展示演示内容')+post('发布内容','publish')+post('保存草稿','draft','')+action('previewCMS','预览内容','','','eye')+site(draftPage==='home'?'/':'/'+draftPage,'查看公开页面')+'</div>')+revision)+'</form>';
}
function cmsFields(){
  const s=working;
  if(draftPage==='home'){
    const featured=db.machines.filter(m=>m.published&&m.status==='available');
    const options=Object.fromEntries(featured.map(m=>[m.code,m.code+' · '+m.brand+' '+m.model]));
    return panel('首页首屏','<div class="astack">'+field('heroTitle','英文主标题 *',s.heroTitle,'text','maxlength="80"')+field('heroText','英文描述',s.heroText,'area','maxlength="180"')+field('aboutIntro','公司摘要',s.aboutIntro,'area','maxlength="300"')+thumb(s.heroImage)+field('heroFile','替换主图','','file','accept="image/jpeg,image/png,image/webp"')+action('clearHero','移除主图','','asm')+'</div>')+panel('推荐设备',small('XL75-6+L 实机预览固定在首位。其余 5 个位置按下方顺序展示在售设备，第 6 项作为候补。')+grid(Array.from({length:6},(_,i)=>sel('feat'+i,'位置 '+(i+1),options,s.featured[i],'自动补足')).join('')));
  }
  if(draftPage==='services')return s.services.map((v,i)=>panel('服务项目 '+(i+1),'<div class="astack">'+field('st'+i,'英文名称 *',v.title,'text','maxlength="80"')+field('sr'+i,'服务地区 *',v.regions,'text','maxlength="120"')+field('sd'+i,'内容与办理方式 *',v.description,'area','maxlength="1200"')+check('se'+i,'在网站展示',v.enabled)+'</div>',row((i?action('upSvc','上移',i,'asm'):'')+(i<s.services.length-1?action('downSvc','下移',i,'asm'):'')+action('delSvc','移除',i,'asm adanger')))).join('')+action('addSvc','新增服务','','','plus');
  if(draftPage==='about')return panel('公司介绍','<div class="astack">'+field('aboutBody','公司英文正文 *',s.aboutBody,'area')+small('团队及现场图片，最多 8 张。仅上传有展示授权的图片。')+s.aboutImages.map((src,i)=>row(thumb(src)+(i?action('upAbout','上移',i,'asm'):'')+action('delAbout','移除',i,'asm adanger'))).join('')+field('aboutFile','上传现场图片','','file','accept="image/jpeg,image/png,image/webp" multiple')+'</div>');
  return panel(cms[draftPage],draftPage==='parts'?field('partsIntro','配件范围和填写提示 *',s.partsIntro,'area'):field('privacy','英文隐私说明 *',s.privacy,'area','style="min-height:340px"'));
}
function readCMS(f){
  const a=data(f);
  if(draftPage==='services')working.services.forEach((v,i)=>Object.assign(v,{title:a['st'+i],regions:a['sr'+i],description:a['sd'+i],enabled:!!a['se'+i]}));
  else for(const k of Object.keys(working))if(typeof a[k]==='string')working[k]=a[k];
  if(draftPage==='home')working.featured=Array.from({length:6},(_,i)=>a['feat'+i]);
}
function saveContent(f,mode){
  if(!editor||!current())return;
  readCMS(f);
  const page=(db.content??={})[draftPage]??={};
  if((page.rev||0)!==version)return flag(f,'页面已被其他员工修改，请重新加载，再核对差异。');
  if(mode==='draft')page.draft=working;
  else{
    if(draftPage==='services'){
      if(working.services.some(s=>!s.title||!s.regions||!s.description))return flag(f,'请将每个服务项目的名称、地区和说明填写完整。');
      db.services=working.services;
    }else{
      let s={...working};
      if(['heroTitle','aboutBody','privacy','partsIntro'].some(k=>k in s&&!s[k]))return flag(f,'请填写全部带星号的英文内容。');
      if(draftPage==='home'){
        const codes=s.featured.filter(Boolean);
        if(new Set(codes).size!==codes.length)return flag(f,'同一台推荐设备只能选择一次。');
        if(codes.some(c=>!db.machines.some(m=>m.code===c&&m.published&&m.status==='available')))return flag(f,'推荐设备的库存已变更，请重新载入。');
        db.featured=codes;delete s.featured;
      }
      if(draftPage==='privacy'){
        const {privacy,privacyVersion,privacyDate}=db.site;
        (db.privacyArchive??=[]).unshift({privacy,privacyVersion,privacyDate});
        s.privacyVersion=String((parseInt(privacyVersion,10)||db.privacyArchive.length)+1);s.privacyDate=L.today();
      }
      Object.assign(db.site,s);
    }
    page.draft=null;
  }
  Object.assign(page,{rev:version+1,updatedBy:user.name,updatedAt:now()});
  audit(mode==='draft'?'保存内容草稿':'发布内容',cms[draftPage]);persist(mode==='draft'?'草稿已保存':'网站内容已发布');
}
function viewContent(){
  const s=working;
  const pics=images=>'<div class="apics">'+images.filter(Boolean).map(src=>'<img alt="" src="'+esc(src)+'">').join('')+'</div>';
  popup('内容预览','<div class="astack">'+(s.services?s.services.filter(v=>v.enabled).map(v=>'<h2>'+esc(v.title)+'</h2>'+small(v.regions)+pre(v.description)).join('')||'未启用服务':s.featured?pics([s.heroImage])+'<h1>'+esc(s.heroTitle)+'</h1>'+pre(s.heroText)+row(s.featured.filter(Boolean).map(c=>esc(c)).join(' · '))+pre(s.aboutIntro):s.aboutImages?'<h2>'+esc(db.site.company)+'</h2>'+pre(s.aboutBody)+pics(s.aboutImages):pre(s.partsIntro??s.privacy))+'</div>');
}
function notices(){
  const items=sortQ().filter(q=>(!get('notice')||q.notice===get('notice'))&&q.id.includes(get('q').toUpperCase()));
  return title('内部通知','通知仅在本机模拟，业务进度与通知状态分别记录。',admin?link('/settings','发信设置','','settings'):'')+panel('',filters(field('q','询盘号',get('q'),'search')+sel('notice','通知状态',notice,get('notice'),'全部'))+paged(items,rows=>table('关联询盘|类型|提交时间|通知状态|操作',rows.map(q=>tr([link('/inquiries/'+q.id,esc(q.id)),kinds[q.type],time(q.createdAt),tag(notice,q.notice),action('notice','查看详情',q.id,'alink')+(admin&&q.notice==='failed'?action('retry','手动重发',q.id,'asm'):'')])))),'',false);
}
function noticeDetail(id){
  const q=db.inquiries.find(q=>q.id===id);
  if(!q)return;
  popup('内部通知',kv([['主题',q.id+' · '+kinds[q.type]],['设备编号',q.code],['提交时间',time(q.createdAt)],['通知状态',notice[q.notice]],...(admin?[['当前收件箱',db.site.notifyEmail]]:[]),...(q.notice==='failed'?[['失败原因','模拟邮件服务暂不可用']]:[])])+info('演示不产生真实邮件。发送失败时，应在首次失败后 1、5、30 分钟重试，全部失败才可手动重发。')+(q.attempts||[]).map(t=>'<div class="aentry">'+time(t.at)+' · '+esc(t.by)+' · '+notice[t.result]+'</div>').join(''));
}
function retry(id){
  if(!admin||!current())return;
  const q=db.inquiries.find(q=>q.id===id);
  if(q?.notice!=='failed')return L.toast('该通知无需重发。');
  q.notice=db.demo.notifyFail?'failed':'sent';
  (q.attempts??=[]).unshift({at:now(),by:user.name,result:q.notice});
  audit('手动重发通知',id,notice[q.notice]);persist(q.notice==='sent'?'演示重发成功，未生成新询盘。':'重发失败，请在演示指南关闭邮件故障。');
}
function settings(){
  const s=db.site;
  version=s.rev||0;
  return title('站点设置','公开联系方式与内部收件地址分别维护。')+'<form class="astack" data-form="settings">'+errors+pair(panel('公开信息','<div class="astack">'+field('company','英文公司名称 *',s.company,'text','required')+field('email','公开邮箱 *',s.email,'email','required')+grid(field('phone','电话（含国际区号）',s.phone,'tel')+field('whatsapp','WhatsApp',s.whatsapp,'tel'))+field('address','英文地址',s.address,'area')+post('保存站点设置')+'</div>'),panel('内部通知','<div class="astack">'+field('notifyEmail','业务收件邮箱 *',s.notifyEmail,'email','required')+small('只有管理员可见。请使用演示邮箱，保存设置后可测试。')+action('test','模拟发送测试通知')+link('/notices','查看通知记录')+'</div>'))+'</form>';
}
function saveSettings(f){
  if(!admin||!current())return;
  if((db.site.rev||0)!==version)return flag(f,'配置已被其他人修改，请重新载入。');
  const a=data(f);
  if(!a.company)return flag(f,'请填写公司名称。','company');
  for(const key of ['phone','whatsapp'])if(a[key]&&!/^\+\d{8,15}$/.test(a[key].replace(/[\s-]/g,'')))return flag(f,'请输入 + 号和 8–15 位数字。',key);
  a.whatsapp=a.whatsapp.replace(/[\s-]/g,'');
  Object.assign(db.site,a,{rev:version+1});audit('更新站点设置','公开信息与内部收件地址');persist('站点设置已保存');
}
function accounts(){
  return title('员工账号','使用演示身份切换。邀请和重置仅记录模拟动作，不发送邮件。',action('invite','邀请员工','','apri','plus'))+panel('',paged(db.users,users=>table('员工|工作邮箱|角色|账号状态|操作',users.map(u=>tr([esc(u.name)+(u.id===user.id?'（我）':''),esc(u.email),role[u.role],tag({on:'启用',off:'停用'},u.enabled?'on':'off'),row(action('editUser','编辑角色',u.id,'alink')+action('toggleUser',u.enabled?'停用':'启用',u.id,'asm')+action('resetUser','模拟重置',u.id,'asm'))])))),'',false)+info('账号变更后需重新选择身份。最后一位启用的管理员不能停用或改为其他角色。');
}
function editAccount(u){
  popup(u?'编辑员工':'邀请员工','<form class="astack" data-form="account">'+errors+'<input type="hidden" name="id" value="'+esc(u?.id)+'">'+field('name','员工姓名 *',u?.name,'text','maxlength="40" required')+field('email','工作邮箱 *',u?.email,'email','required')+sel('role','角色',role,u?.role||'sales',false)+(!u?small('演示将直接创建可切换的员工账号。正式邀请链接有效期为 24 小时。'):'')+post(u?'保存员工':'模拟邀请')+'</form>');
}
function accountChange(op,id,f){
  if(!admin||!current())return;
  const u=staff(id),a=f?data(f):null;
  if(id&&!u)return;
  const last=u?.enabled&&u.role==='admin'&&!db.users.some(x=>x.enabled&&x.role==='admin'&&x.id!==id);
  if(last&&(op==='toggleUser'||a&&a.role!=='admin'))return f?flag(f,'请保留至少一位启用的管理员。'):L.toast('不能停用最后一位管理员。');
  let label;
  if(a){
    if(!a.name||db.users.some(x=>x.id!==id&&x.email.toLowerCase()===a.email.toLowerCase()))return flag(f,'请填写员工姓名，工作邮箱不得重复。');
    if(u){label='修改员工角色';Object.assign(u,a)}
    else{label='模拟邀请';a.id=uid();a.enabled=true;db.users.push(a)}
  }else{
    label=op==='toggleUser'?(u.enabled?'停用账号':'启用账号'):'模拟重置密码';
    if(!confirm(label+' · '+u.name+'？'+(op==='resetUser'?'重置链接有效期 30 分钟，演示不发信。':'')))return;
    if(op==='toggleUser')u.enabled=!u.enabled;
  }
  if(u)u.rev=(u.rev||0)+1;
  audit(label,id||a.id,a?role[a.role]:'成功');persist(label+'成功');
}
function logs(){
  const term=get('q').toLowerCase(),entries=db.logs.filter(h=>[h.staff,h.action,h.object].some(v=>String(v||'').toLowerCase().includes(term)));
  return title('审计日志','按北京时间倒序排列，记录操作对象和结果，隐藏联系方式与询盘正文。')+panel('',filters(field('q','操作人、动作或对象',get('q'),'search'))+paged(entries,arr=>table('操作时间|操作人|动作|对象|结果',arr.map(v=>tr([time(v.at),esc(v.staff),esc(v.action),esc(v.object),esc(v.result)])))),'',false);
}

function formSubmit(ev){
  ev.preventDefault();
  const f=ev.target,op=f.dataset.form,mode=ev.submitter?.value;
  if(op==='filter'){
    const a=data(f);
    if(a.from&&a.to&&a.from>a.to)return L.toast('起始日期不能晚于结束日期。');
    return L.go(L.url(path('/'+area),a));
  }
  if(op==='machine'){
    if(mode==='show')return popup('设备预览',previewMachine(modelData(f)));
    return saveMachine(f,mode||'draft');
  }
  if(op==='cms')return saveContent(f,mode||'draft');
  if(op==='account')return accountChange(op,data(f).id,f);
  if(op==='settings')return saveSettings(f);
  if(op==='assign'||op==='follow')return updateInquiry(op,f,mode||'follow');
}
async function formChange(ev){
  const input=ev.target,f=input.form,k=input.name;
  if(!f)return;
  if(k==='type'&&f.dataset.form==='machine'){
    if(input.value==='postpress'){
      if(!confirm('切换到印后设备将清空色数、尺寸、印数、翻转、上光和 UV 参数，继续吗？')){input.value='offset';return}
      el.querySelectorAll('#aParam input,#aParam select').forEach(v=>v.value='');
    }
    el.querySelector('#aParam').hidden=input.value==='postpress';
  }
  if(k==='brand')el.querySelector('#aNewBrand').hidden=input.value!=='__new__';
  if(k==='unknown')f.elements.year.disabled=input.checked;
  if(k==='status'&&f.dataset.form==='machine'){
    el.querySelector('#aeffect').innerHTML=info(visitor[input.value]);
    el.querySelector('#areason').hidden=working.status!=='sold'||input.value==='sold';
  }
  if(input.type!=='file'||!input.files.length)return;
  const files=[...input.files];input.value='';
  if(k==='upload'&&media.length+files.length>20||k==='aboutFile'&&working.aboutImages.length+files.length>8)return flag(f,'图片已超出数量限制。');
  const buttons=[...f.querySelectorAll('button:not(:disabled),input[type=file]')];
  buttons.forEach(b=>b.disabled=true);
  try{
    const imgs=[];
    for(const file of files)imgs.push(await shrink(file));
    if(!f.isConnected)return;
    if(k==='upload'){readMedia();media.push(...imgs.map(src=>({src,source:'',ok:false,alt:''})));showMedia()}
    else{readCMS(f);if(k==='heroFile')working.heroImage=imgs[0];else working.aboutImages.push(...imgs);el.querySelector('#acms').innerHTML=cmsFields()}
    L.toast('图片已添加，保存后生效。');
  }catch(e){flag(f,e.message)}
  finally{buttons.forEach(b=>b.disabled=false)}
}
function click(ev){
  if(ev.target.closest('.anav'))el.classList.remove('aopen');
  const b=ev.target.closest('[data-act]');if(!b)return;
  const {act,value:v}=b.dataset,i=Number(v),f=b.form;
  if(act==='dismiss')return el.querySelector('dialog').close();
  if(act==='menu')return el.classList.toggle('aopen');
  if(act==='enter'){
    db=L.db=L.read();const u=staff(v);if(!u?.enabled)return L.refresh();
    user=u;writeSession({id:u.id,role:u.role,rev:u.rev||0,at:Date.now(),last:Date.now()});
    audit('进入演示后台',role[u.role]);
    return persist('已进入'+role[u.role]+'工作台',L.path==='/admin'&&u.role==='sales'?'/inquiries':undefined);
  }
  if(act==='logout'){writeSession(null);window.scrollTo(0,0);return go('')}
  if(act==='page'){let p=new URLSearchParams(L.params);p.set('page',v);return go('/'+area+'?'+p)}
  if(act==='claim')return updateInquiry('claim');
  if(act==='notice'&&seller)return noticeDetail(v);
  if(act==='retry')return retry(v);
  if(act==='off')return offline(v);
  if(editor&&area==='machines'){
    if(act==='preview')return popup('设备预览',previewMachine(modelData(f)));
    readMedia();
    if(act==='sample'){
      if(media.length>=20)return L.toast('每台最多 20 张图片。');
      media.push({src:f.elements.type.value==='postpress'?'assets/fold.webp':'assets/xl5.webp',source:'本地演示素材',ok:true,alt:''});
    }
    if(act==='cover')media.unshift(...media.splice(i,1));
    if(act==='remove'){
      if(i===0&&media.length>1)return L.toast('请先指定其他图片为封面。');
      media.splice(i,1);
    }
    if(act==='back'||act==='next')media.splice(i+(act==='back'?-1:1),0,...media.splice(i,1));
    return showMedia();
  }
  if(editor&&area==='pages'){
    if(act==='oldprivacy')return popup('历史隐私说明',pre(db.privacyArchive[i].privacy));
    readCMS(f);
    if(act==='previewCMS')return viewContent();
    if(act==='clearHero')working.heroImage='';
    if(act==='addSvc')working.services.push({id:uid(),title:'',regions:'',description:'',enabled:true,image:'assets/service.webp'});
    if(act==='delSvc'&&confirm('移除该服务项目？发布后网站将不再显示。'))working.services.splice(i,1);
    if(act==='upSvc'||act==='downSvc')working.services.splice(i+(act==='upSvc'?-1:1),0,...working.services.splice(i,1));
    if(act==='upAbout')working.aboutImages.splice(i-1,0,...working.aboutImages.splice(i,1));
    if(act==='delAbout')working.aboutImages.splice(i,1);
    return el.querySelector('#acms').innerHTML=cmsFields();
  }
  if(!admin)return;
  if(act==='editUser'||act==='invite')return editAccount(staff(v));
  if(act==='toggleUser'||act==='resetUser')return accountChange(act,v);
  if(act==='test'&&current()){
    audit('模拟测试通知','内部邮箱',db.demo.notifyFail?'失败':'成功');
    persist(db.demo.notifyFail?'模拟发送失败，请关闭演示邮件故障。':'模拟发送成功，未发送真实邮件。');
  }
}
function cleanup(){
  if(!seller)return;
  const nowCN=new Date(Date.now()+28800000),cutoff=new Date(Date.UTC(nowCN.getUTCFullYear()-2,nowCN.getUTCMonth(),nowCN.getUTCDate()-(nowCN.getUTCHours()<3?1:0),-5));
  let count=0;
  db.inquiries.forEach((q,i)=>{
    if(q.anonymous||q.stage!=='closed'||!q.closedAt||new Date(q.closedAt)>cutoff)return;
    const {id,type,intent,code,snapshot,stage,notice,createdAt,closedAt}=q;
    db.inquiries[i]={id,type,intent,code,snapshot,stage,notice,createdAt,closedAt,owner:'',history:[],anonymous:true};count++;
  });
  if(count){audit('匿名化已关闭询盘',count+' 条');try{L.save()}catch{L.toast('本地空间不足，清理记录未保存。')}}
}
L.admin=()=>{
  db=L.db;const parts=L.path.split('/');area=parts[2]||'home';key=parts[3]||'';try{key=decodeURIComponent(key)}catch{key='invalid'}
  session=readSession();user=staff(session?.id);working=null;media=[];
  const authorized=valid(session,user);
  let body;
  if(!authorized){admin=editor=seller=false;writeSession(null);body=login()}
  else{
    session.last=Date.now();writeSession(session);
    admin=user.role==='admin';editor=admin||user.role==='editor';seller=admin||user.role==='sales';
    cleanup();
    const view={home,machines:key?machine:machineList,inquiries:key?inquiry:inquiryList,pages:content,settings,users:accounts,logs,notices};
    body=shell(Object.hasOwn(view,area)&&allow(area)?view[area]():panel('无法访问',info('当前账号无权查看该页面，或页面不存在。')+link('','回到工作台')));
  }
  document.title=(authorized?menu[area]?.[0]||'管理后台':'选择演示身份')+' · 利华印刷设备';
  return '<div class="lh-admin" lang="zh-CN">'+body+'<dialog aria-label="管理操作"></dialog></div>';
};
L.bindAdmin=()=>{
  el=document.querySelector('.lh-admin');if(!el)return;
  el.addEventListener('click',click);el.addEventListener('change',formChange);el.addEventListener('submit',formSubmit);
  el.addEventListener('keydown',e=>{if(e.key==='Escape')el.classList.remove('aopen')});
};
})();

