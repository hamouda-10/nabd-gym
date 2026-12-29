'use strict';
const $ = s=>document.querySelector(s);
const {localDay,shift,diff,status:state,eligible,frozen,balance}=Nabd;
const escapeHTML = v=>String(v??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeHTML;
const icon=(key,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${glyphs[key]}</svg>`;
const btn=(a,label,symbol='',cls='',id='',attrs='')=>`<button type="button" class="${cls}" data-act="${a}" data-id="${id}" ${attrs}>${symbol?icon(symbol,18):''}${label}</button>`;
const ib=(a,title,symbol,id='',cls='')=>btn(a,'',symbol,'square '+cls,id,`title="${title}" aria-label="${title}"`);
const dateFmt=(day,options)=>new Date(day+'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn',options);
const dstr=(day,year=true)=>dateFmt(day,{day:'numeric',month:'short',...(year?{year:'numeric'}:{})});
const dayName=d=>dateFmt(d,{weekday:'long'});
const num=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
const money=n=>`<bdi>${num(n/1000)}</bdi> <small>د.أ</small>`;
const digits=v=>v.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15));
const searchKey=v=>digits(v).toLowerCase().replace(/[أإآ]/g,'ا').replace(/[\sـ#-]/g,'');
const match=(m,q)=>[m.id,m.name,m.phone].some(s=>searchKey(String(s)).includes(searchKey(q)));
const labels={active:'نشط',soon:'ينتهي قريبًا',expired:'منتهي',frozen:'مجمّد',archived:'مؤرشف'};
const pages={home:['الرئيسية','LayoutDashboard'],members:['المشتركون','Users'],attendance:['الحضور','ScanFace'],plans:['الباقات','WalletCards'],finance:['المدفوعات','Wallet'],renewals:['التجديدات','CalendarClock'],settings:['الإعدادات','Settings']};
const live=()=>db.members.filter(x=>!x.archived);
const get=id=>db.members.find(m=>m.id===Number(id));
const dayVisits=d=>db.visits.filter(v=>v.day===d);
const upcoming=()=>live().filter(m=>state(m,today)==='soon').sort((a,b)=>a.end.localeCompare(b.end));
const tag=m=>`<span class="tag ${state(m,today)}">${labels[state(m,today)]}</span>`;
const initials=name=>e(name.split(' ').filter(Boolean).slice(0,2).map(s=>s[0]).join(''));
const portrait=m=>m.face==null?`<span class="face letters f${m.id%4}">${initials(m.name)}</span>`:`<span class="face" style="background-position:${m.face%4*100/3}% ${Math.floor(m.face/4)*100/3}%"></span>`;
const person=(m,sub='')=>`<button class="person" data-act="profile" data-id="${m.id}">${portrait(m)}<span><strong>${e(m.name)}</strong><small>${sub||'<bdi>#'+m.id+'</bdi>'}</small></span></button>`;
const empty=label=>`<div class="empty">${icon('ListChecks',28)}<b>${label}</b></div>`;
const storeKey='nabd.club.v1.';
const server=document.documentElement.dataset.storage==='sqlite';
let db, mode='demo', version=0, saved='', busy=false, blocked=false;
let today=localDay(), page='home', filter='all', term='', cursor=0, range=7, logDay=today, period='month', ledgerTab='paid';
const popup=$('#popup');
let toastId;
function toast(text,bad=false){
  clearTimeout(toastId);
  $('#toast').className=bad?'error':'';
  $('#toast').innerHTML=icon(bad?'CircleAlert':'CircleCheck')+e(text);
  $('#toast').hidden=false;
  toastId=setTimeout(()=>$('#toast').hidden=true,3400);
}
function alertBar(message) {
  $('#notice').hidden=false;
  $('#notice').textContent=message;
}
async function loadData(target){
  let data=null;
  if(server){
    const response=await fetch('records/'+target,{cache:'no-store'});
    if(!response.ok) throw Error('تعذّر فتح قاعدة البيانات المحلية');
    const record=await response.json();
    version=record.version;
    data=record.data;
  }else{
    saved=localStorage.getItem(storeKey+target);
    if(saved)data=JSON.parse(saved);
  }
  db=data?Nabd.validate(data):target==='demo'?Nabd.demo():Nabd.empty();
  mode=target;
  blocked=false;
  $('#notice').hidden=true;
  try {localStorage.setItem(storeKey+'mode',mode)}catch{}
}
async function save(change,success,after){
  if(busy||blocked)return;
  busy=true;
  const draft=structuredClone(db);
  try{
    const result=change(draft);
    Nabd.validate(draft);
    const json=JSON.stringify(draft);
    const conflict='تغيّرت السجلات في نافذة ثانية. أعد تحميل الصفحة قبل الحفظ.';
    if(server){
      const response=await fetch('records/'+mode,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({version,data:draft})});
      if(response.status===409)throw Error(conflict);
      if(!response.ok)throw Error('تعذّر حفظ السجل في قاعدة البيانات');
      version=(await response.json()).version;
    }else{
      if(localStorage.getItem(storeKey+mode)!==saved)throw Error(conflict);
      localStorage.setItem(storeKey+mode,json);
      saved=json;
    }
    db=draft;
    popup.close();
    render();
    if(success)toast(success);
    after?.(result);
  }catch(err){
    showError(err.name==='QuotaExceededError'?'مساحة التخزين ممتلئة. صدّر نسخة احتياطية.':err.message);
  }finally{busy=false}
}
function showError(msg){
  if(popup.open&&$('#error')){$('#error').hidden=false;$('#error').textContent=msg}
  else toast(msg,true);
}
const link=key=>btn('nav',pages[key][0]+(key==='renewals'&&upcoming().length?`<b class="count">${upcoming().length}</b>`:''),pages[key][1],page===key?'selected':'',key,page===key?'aria-current="page"':'');
const brand=`<button class="brand" data-act="nav" data-id="home" aria-label="نبض، الرئيسية"><img src="assets/nabd.svg" alt="">نبض</button>`;
function render(){
  const profile={name:db.manager,id:0,face:mode==='demo'?15:null};
  $('#rail').innerHTML=`<div class="brandrow">${brand}${ib('menu','إغلاق القائمة','X','','mobile')}</div>
    <nav>${['home','members','attendance','plans','finance','renewals'].map(link).join('')}</nav>
    <div class="foot">${link('settings')}</div>`;
  $('#dock').innerHTML=link('home')+link('members')+btn('checkin','حضور','ScanLine','scan')+link('finance')+btn('menu','المزيد','Menu');
  $('#top').innerHTML=`<div class="heading">${ib('menu','فتح القائمة','Menu','','mobile')}${brand}</div>
    <div class="tools">
      ${ib('find','البحث عن مشترك (Ctrl K)','Search','','find')}
      ${ib('alerts','تنبيهات التجديد','Bell','',upcoming().length?'dot':'')}
      <button class="user place" data-act="nav" data-id="settings">${portrait(profile)}<span><strong>${e(profile.name)}</strong><small>${mode==='demo'?'بيانات تجريبية':e(db.club)}</small></span>${icon('ChevronDown',15)}</button>
    </div>`;
  $('#page').innerHTML=({home,members,attendance,plans,finance,renewals,settings})[page]();
  document.title=pages[page][0]+' | نبض';
}
function nav(where,f='all'){
  page=where; filter=f;term='';cursor=0;period='month';ledgerTab='paid';logDay=today;
  popup.close();document.body.classList.remove('open');render();
  window.scrollTo(0,0);
}
const lineTitle=(title,actions='',sub='')=>`<div class="sectionHead"><div><h2>${title}</h2>${sub?'<p>'+sub+'</p>':''}</div><div class="actions">${actions}</div></div>`;
const newBtn=btn('new','إضافة مشترك','Plus','primary');
const checkBtn=btn('checkin','تسجيل حضور','ScanLine','outline');
const see=(to)=>btn('nav','عرض الكل'+icon('ArrowLeft',16),'','textLink',to);
const agenda=()=>`<span class="date">${icon('CalendarDays',16)}${dayName(today)}، ${dstr(today)}</span>`;
function stats(){
  const ms=live();
  const total=db.ledger.filter(l=>l.day.startsWith(today.slice(0,7))).reduce((v,l)=>v+l.paid,0);
  const cards=[
    ['members','إجمالي المشتركين',num(ms.length)],
    ['attendance','حضور اليوم',dayVisits(today).length],
    ['renewals','تنتهي خلال أسبوع',upcoming().length],
    ['finance','إيرادات الشهر',money(total)]
  ];
  return `<section class="metrics panel" aria-label="ملخص النادي">${cards.map(([to,k,v])=>`<button data-act="nav" data-id="${to}" class="metric">
    <img width="70" height="70" alt="" src="assets/${to}.svg">
    <span><span class="metricLabel">${k}</span><span class="metricVal">${v}</span></span>${icon('ArrowUpLeft',17)}</button>`).join('')}</section>`;
}
function chart(){
  const days=Array.from({length:range},(_,i)=>shift(today,i-range+1));
  const values=days.map(d=>dayVisits(d).length);
  const total=values.reduce((a,b)=>a+b,0);
  const peak=Math.max(...values,1),step=Math.max(1,Math.ceil(peak/15)*5);
  const heights=values.map(v=>v/(3*step)*100);
  const dx=600/(range-1);
  const trend=heights.reduce((path,h,i)=>{
    if(!i)return 'M0 '+(100-h);
    return path+' C'+(i-.58)*dx+' '+(100-heights[i-1])+' '+(i-.42)*dx+' '+(100-h)+' '+i*dx+' '+(100-h);
  },'');
  let last=Math.max(0,values.lastIndexOf(Math.max(...values)));
  return `<article class="panel chart">
    ${lineTitle('حركة الحضور',`<label class="range"><select aria-label="فترة الحضور" id="range">${[7,14,30].map(n=>`<option ${n===range?'selected':''} value="${n}">آخر ${n} ${n===7?'أيام':'يومًا'}</option>`).join('')}</select>${icon('ChevronDown',14)}</label>`)}
    <div class="total"><strong>${num(total)}</strong> زيارة</div>
    <div class="graph" dir="ltr">
      ${[0,1,2,3].map(i=>`<div class="rule" style="bottom:${i*100/3}%"><span>${step*i}</span></div>`).join('')}
      <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="stream" x2="0" y2="1"><stop stop-color="#d4fc60" stop-opacity=".35"/><stop offset="1" stop-color="#c2f042" stop-opacity=".01"/></linearGradient></defs>
        <path d="${trend}V100H0Z" fill="url(#stream)"/>
        <path d="${trend}" stroke="var(--lime)" stroke-width="2.8" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="bars r${range}">${days.map((d,i)=>`<button class="bar ${i===range-1?'current':''} ${i===last?'high':''}" data-act="logs" data-id="${d}" aria-label="${dstr(d)}، ${values[i]} زيارة" style="--x:${i*100/(range-1)}%;--h:${heights[i]}%;--w:${100/(range-1)}%">
        <b>${values[i]}</b><span>${range===7?(d===today?'اليوم':dayName(d)):i===range-1?'اليوم':i%Math.ceil(range/6)===0&&i<range-2?Number(d.slice(-2)):''}</span></button>`).join('')}</div>
    </div>
  </article>`;
}
function track(){
  return `<svg class="track" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true">
    <g stroke="#f7f2ff" stroke-width="1.1" opacity=".5" fill="none">
      ${Array.from({length:15},(_,i)=>`<path d="M-60 ${45+i*16} Q190 ${-145+i*25} ${453+i*5} 358"/>`).join('')}
    </g>
    <path d="M-5 145L240 325M44 -20L373 320" stroke="#ddd4ff" stroke-width="55" opacity=".17"/>
  </svg>`;
}
function home(){
  const latest=live().slice(0,6);
  const alerts=upcoming();
  return `<h1 class="sr">لوحة التحكم</h1>
  <div class="overview lead">
    <section class="hero">
      ${track()}<img class="weight" src="assets/weight.svg" alt="">
      <div class="welcome">${agenda()}<h2>أهلًا، كابتن ${e(db.manager.split(' ')[0])}</h2>
      <div class="actions">${checkBtn}${newBtn}</div></div>
    </section>
    ${chart()}
  </div>
  ${stats()}
  <div class="overview detail">
    <article class="panel tablePanel">${lineTitle('المشتركون',see('members'))}${table(latest,true)}</article>
    <article class="panel urgent">${lineTitle('تجديدات قريبة <b class="count">'+alerts.length+'</b>',see('renewals'))}${renewRows(alerts.slice(0,6))}</article>
  </div>
  <article class="panel recent">${lineTitle('آخر الحاضرين',see('attendance'))}<div class="recentGrid">${visitRows(dayVisits(today).slice(0,4))}</div></article>`;
}
function table(ms,compact=false){
  if(!ms.length)return empty('لا يوجد مشتركون في هذه القائمة');
  return `<div class="gridTable ${compact?'mini':''}"><div class="trow thead"><span>المشترك</span>${compact?'':'<span class="col-phone">الهاتف</span>'}<span class="col-plan">الباقة</span><span class="col-date">تاريخ الانتهاء</span><span>الحالة</span>${compact?'':'<span class="col-due">المستحق</span>'}<span></span></div>
  ${ms.map(m=>`<div class="trow entry" data-act="profile" data-id="${m.id}">${person(m)}${compact?'':`<bdi class="col-phone">${e(m.phone)}</bdi>`}<span class="col-plan">${e(m.plan)}</span><span class="col-date">${dstr(m.end,!compact)}</span><span>${tag(m)}</span>${compact?'':'<span class="col-due">'+money(balance(db,m.id))+'</span>'}${ib('profile','إدارة اشتراك '+e(m.name),'Ellipsis',m.id)}</div>`).join('')}</div>`;
}
const query=()=>`<label class="query">${icon('Search',18)}<input id="query" type="search" aria-label="بحث في القائمة" placeholder="الاسم، الهاتف أو رقم العضوية" value="${e(term)}"></label>`;
const tabs=(list,current,act='filter')=>`<div class="tabs">${Object.entries(list).map(([k,v])=>btn(act,v,'',current===k?'on':'',k)).join('')}</div>`;
const isoField=(v,max=today)=>`<input type="date" id="logDay" aria-label="التاريخ" max="${max}" value="${v}">`;
function paged(items,content){
  const size=12,max=Math.max(0,Math.ceil(items.length/size)-1);
  cursor=Math.min(max,Math.max(0,cursor));
  return content(items.slice(cursor*size,(cursor+1)*size))+(items.length<=size?'':`<div class="pager">${ib('prev','السابقة','ChevronRight','',cursor?'':'muted')}<bdi>${cursor+1} / ${max+1}</bdi>${ib('next','التالية','ChevronLeft','',cursor===max?'muted':'')}</div>`);
}
function pageTitle(title,kind,actions,description=''){
  return `<div class="innerHeading"><img src="assets/${kind}.svg" alt="">${lineTitle(title,actions,description)}</div>`;
}
function members(){
  const counts={all:0,...Object.fromEntries(Object.keys(labels).map(k=>[k,0]))};
  for(const m of db.members){
    counts[state(m,today)]++;
    if(!m.archived)counts.all++;
  }
  const sections=Object.fromEntries(Object.entries({all:'الكل',...labels}).map(([k,title])=>[k,`${title} <span>${counts[k]}</span>`]));
  return pageTitle('سجل المشتركين','members',btn('csv','تصدير','Download','outline')+newBtn,live().length+' مشتركًا في السجل')+
    `<article class="panel listings"><div class="barTools">${query()}${tabs(sections,filter)}</div><div id="rows">${rows()}</div></article>`;
}
function rows(){
  if(page==='members')return paged(db.members.filter(m=>(filter==='all'?!m.archived:state(m,today)===filter)&&match(m,term)),table);
  if(page==='attendance')return paged(dayVisits(logDay).filter(v=>match(get(v.mid),term)),v=>visitRows(v,true));
  if(page==='finance'){
    if(ledgerTab==='due')return paged(db.members.filter(m=>balance(db,m.id)>0&&match(m,term)),ms=>ms.map(m=>`<div class="item">${person(m)}<span>${money(balance(db,m.id))}</span>${btn('settle','تسديد','','outline',m.id)}</div>`).join('')||empty('لا توجد أرصدة مستحقة'));
    return paged(entries().filter(r=>match(get(r.mid),term)),transactions);
  }
  const list=filter==='expired'?live().filter(m=>state(m,today)==='expired').sort((a,b)=>b.end.localeCompare(a.end)):upcoming();
  return paged(list.filter(m=>match(m,term)),renewRows);
}
function attendance(){
  const end=logDay>shift(today,-7)?today:logDay;
  const week=Array.from({length:7},(_,i)=>shift(end,i-6));
  const counts=week.map(d=>dayVisits(d).length);
  const max=Math.max(...counts,1);
  const strip=`<div class="panel week">${week.map((d,i)=>`<button data-act="logs" data-id="${d}" class="${d===logDay?'chosen':''}" aria-pressed="${d===logDay}">
    <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" stroke="currentColor" opacity=".12" stroke-width="4" fill="none"/>
    <circle cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${counts[i]*100/max} 100" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none" transform="rotate(-90 20 20)"/></svg>
    <span><small>${d===today?'اليوم':dayName(d)} <bdi>${+d.slice(-2)}</bdi></small><strong>${counts[i]}</strong></span>
  </button>`).join('')}</div>`;
  return pageTitle('سجل الحضور','attendance',btn('checkin','تسجيل حضور','ScanLine','primary'),dayVisits(logDay).length+' زيارة يوم '+dstr(logDay))+strip+
    `<article class="panel listings"><div class="barTools">${query()}${isoField(logDay)}</div><div id="rows">${rows()}</div></article>`;
}
function visitRows(vs,full=false){
  return vs.map(v=>`<div class="item">${person(get(v.mid),full?e(get(v.mid).phone):'سجّل الحضور')}<span class="time">${icon('Clock3',16)}<bdi>${v.time}</bdi></span>${full&&v.day===today?ib('undo','إلغاء حضور اليوم','RotateCcw',v.mid):''}</div>`).join('')||empty('لا يوجد حضور مسجّل');
}
function renewals(){
  return pageTitle('متابعة الاشتراكات','renewals',agenda(),'الاشتراكات المنتهية والتي تنتهي خلال 7 أيام')+`<article class="panel listings"><div class="barTools">${query()}${tabs({all:'قريبًا',expired:'منتهية'},filter)}</div><div id="rows">${rows()}</div></article>`;
}
function renewRows(ms){
  return ms.map(m=>{
    const left=diff(today,m.end);
    return `<div class="item renew">${person(m,dstr(m.end))}<span class="days">${left<0?'انتهى':left===0?'اليوم':left===1?'غدًا':left===2?'بعد يومين':'بعد '+left+' أيام'}</span>
      ${ib('reminder','تذكير بالتجديد','MessageCircle',m.id)}${btn('renew','تجديد','','outline',m.id)}</div>`;
  }).join('')||empty('لا توجد تجديدات مطلوبة');
}
function plans(){
  const cards=db.plans.map((p,i)=>`<article class="panel plan tier${i%4} ${p.disabled?'inactive':''}"><div class="line"><span class="pack"><img src="assets/members.svg" alt=""></span>${ib('plan','تعديل الباقة','Pencil',p.id)}</div>
    <h2>${e(p.name)}</h2><p>${p.days} يوم</p><strong>${money(p.price)}</strong><hr>
    <div class="line">${p.disabled?'الباقة موقوفة':live().filter(m=>m.planId===p.id&&eligible(m,today)).length+' اشتراك سارٍ'}${btn('togglePlan',p.disabled?'تفعيل':'إيقاف','','outline',p.id)}</div></article>`).join('');
  return pageTitle('باقات النادي','members',btn('plan','إضافة باقة','Plus','primary'),'تغييرات المدة والسعر تنطبق على المبيعات الجديدة فقط.')+`<div class="packs">${cards}</div>`;
}
const entries=()=>db.ledger.filter(t=>period==='all'||(period==='month'?t.day.startsWith(today.slice(0,7)):t.day===today));
function transactions(list){
  return list.map(t=>`<div class="item trans">${person(get(t.mid),dstr(t.day))}<span>${e(t.type)}<small>${e(t.plan)}</small></span><span class="method">${t.paid?e(t.method):'دون دفعة'}</span><b>${money(t.paid)}</b>${ib('receipt','إيصال رقم '+t.id,'ReceiptText',t.id)}</div>`).join('')||empty('لا توجد عمليات');
}
function finance(){
  const paid=entries().reduce((a,t)=>a+t.paid,0),due=db.ledger.reduce((a,t)=>a+t.price-t.paid,0);
  const byMethod=Nabd.methods.map(method=>({method,sum:entries().reduce((a,t)=>a+(t.method===method?t.paid:0),0)}));
  const split=`<div class="panel sources">${byMethod.map(({method,sum},i)=>`<div class="methodSum"><span>${icon(['Banknote','CreditCard','Landmark'][i],18)}${method}</span><b>${money(sum)}</b><div><i style="width:${paid?100*sum/paid:0}%"></i></div></div>`).join('')}</div>`;
  return pageTitle('سجل المدفوعات','finance',tabs({today:'اليوم',month:'هذا الشهر',all:'كل الفترات'},period,'period'))+
  `<div class="duo"><div class="panel summary"><span>المقبوضات خلال الفترة</span><b>${money(paid)}</b></div><div class="panel summary"><span>الرصيد المستحق لكل الفترات</span><b>${money(due)}</b></div></div>${split}
  <article class="panel listings"><div class="barTools">${query()}${tabs({paid:'العمليات',due:'الذمم كاملة'},ledgerTab,'ledger')}</div><div id="rows">${rows()}</div></article>`;
}
function settings(){
  const isDemo=mode==='demo';
  return lineTitle('الإعدادات',agenda())+`<div class="prefs">
    <article class="panel">${lineTitle('بيانات النادي')}<form data-form="club">
      ${field('اسم النادي','club',db.club,'text','maxlength="42"')}${field('اسم المدير','manager',db.manager,'text','maxlength="36"')}
      <button class="primary">حفظ التعديلات</button></form></article>
    <article class="panel">${lineTitle(isDemo?'أنت في النسخة التجريبية':'أنت في سجلات النادي')}<p>بيانات العرض منفصلة عن سجلات النادي. يمكنك التبديل بينهما في أي وقت دون حذف أي سجل.</p>
    ${btn('switch',isDemo?'فتح سجلات النادي':'الرجوع للتجربة','ArrowLeftRight','primary')}
    ${isDemo?btn('reset','إعادة ضبط التجربة','RotateCcw','outline'):''}</article>
    <article class="panel">${lineTitle('نسخ البيانات واستعادتها')}<p>${server?'تُحفظ البيانات في قاعدة SQLite على هذا الكمبيوتر.':'تُحفظ البيانات في هذا المتصفح فقط. قد تفقدها عند مسح بيانات الموقع.'} احفظ نسخة احتياطية بانتظام في مكان خاص.</p>
    <div class="actions">${btn('backup','نسخة احتياطية','Download','outline')}${btn('restore','استعادة نسخة','Upload','outline')}</div></article>
  </div>`;
}
function modal(title,body,cls=''){
  popup.className=cls;
  popup.innerHTML=`<div class="dialogHead"><h2>${title}</h2>${ib('close','إغلاق','X')}</div><div class="dialogContent"><p id="error" role="alert" hidden></p>${body}</div>`;
  if(!popup.open)popup.showModal();
  popup.scrollTop=0;
  const first=popup.querySelector('[autofocus]');
  if(first)first.focus();
}
const field=(label,name,v='',type='text',attrs='')=>`<label class="field">${label}<input name="${name}" value="${e(v)}" type="${type}" required ${attrs}></label>`;
const amountInput=(label,value)=>field(label,'paid',value/1000,'number',`min="0" max="${value/1000}" step="0.001" inputmode="decimal"`);
const selection=(label,key,opts,val)=>`<label class="field">${label}<select name="${key}" required>${opts.map(([k,name])=>`<option value="${e(k)}" ${k===val?'selected':''}>${e(name)}</option>`).join('')}</select></label>`;
const method=()=>selection('طريقة الدفع','method',Nabd.methods.map(k=>[k,k]));
const form=(type,id,html,label,cls='primary')=>`<form data-form="${type}" data-id="${id||''}">${html}<div class="dialogFoot"><button class="${cls}">${label}</button>${btn('close','إلغاء','','outline')}</div></form>`;
const noteLine=(label,value)=>`<div class="line"><span>${label}</span><b>${value}</b></div>`;
function membership(type,m){
  const edit=type==='edit',renew=type==='renew';
  const available=db.plans.filter(p=>!p.disabled);
  if(!edit&&!available.length){modal('الباقات موقوفة',btn('nav','إدارة الباقات','','primary','plans'));return}
  const p=available.find(p=>p.id===m?.planId)||available[0];
  const details=renew?person(m):field('اسم المشترك','name',m?.name,'text','minlength="2" maxlength="60" autofocus autocomplete="off"')+
    field('رقم الهاتف','phone',m?.phone,'tel','dir="ltr" maxlength="23" placeholder="07X XXX XXXX"')+
    `<label class="field">ملاحظات (اختياري)<input name="note" maxlength="300" value="${e(m?.note)}"></label>`;
  const choice=edit?'':selection('باقة الاشتراك','plan',available.map(p=>[p.id,p.name+' — '+p.days+' يوم — '+num(p.price/1000)+' د.أ']),p.id)+
    `<div class="pair">${amountInput('المدفوع (د.أ)',p.price)}${method()}</div><div id="quote" class="info"></div>`;
  modal(edit?'تعديل البيانات':renew?'تجديد الاشتراك':'إضافة مشترك',form(type,m?.id,details+choice,edit?'حفظ التعديلات':renew?'تأكيد التجديد':'تسجيل المشترك'));
  if(!edit){
    const f=popup.querySelector('form').elements;
    function update(reset){
      const plan=db.plans.find(p=>p.id===Number(f.plan.value));
      if(reset)f.paid.value=f.paid.max=plan.price/1000;
      const start=m&&m.end>=today?shift(m.end,1):today;
      $('#quote').innerHTML=noteLine('بداية الباقة',dstr(start))+noteLine('تاريخ الانتهاء',dstr(shift(start,plan.days-1)))+
        noteLine('المتبقي على الباقة',money(plan.price-Math.round(Number(f.paid.value)*1000)));
    }
    f.plan.onchange=()=>update(true);f.paid.oninput=()=>update(false);update(false);
  }
}
function profile(m){
  const paid=balance(db,m.id),logs=db.visits.filter(v=>v.mid===m.id),seen=logs[0]?.day===today;
  const due=frozen(m,today);
  const receipts=db.ledger.filter(r=>r.mid===m.id);
  const details=noteLine('آخر باقة',e(m.plan))+noteLine('تاريخ الانتهاء',dstr(m.end))+(due?noteLine('العودة التلقائية',dstr(m.resume)):'')+noteLine('المستحق',money(paid))+noteLine('مرات الحضور',logs.length)+
    (logs.length?noteLine('آخر زيارة',dstr(logs[0].day)+'، '+logs[0].time):'');
  const ops=m.archived?'':(due?btn('resume','فك التجميد','Play','primary',m.id):btn('renew','تجديد الاشتراك','Repeat2','primary',m.id))+
    (eligible(m,today)&&!seen?btn('log','تسجيل حضور','ScanLine','outline',m.id):'')+
    (eligible(m,today)?btn('freeze','تجميد','Snowflake','outline',m.id):'')+
    (paid?btn('settle','تسديد الرصيد','Wallet','outline',m.id):'')+
    btn('reminder','رسالة تذكير','MessageCircle','outline',m.id);
  modal('ملف المشترك',`<div class="identity">${portrait(m)}<div><h2>${e(m.name)}</h2><p><bdi>#${m.id}</bdi> · <bdi>${e(m.phone)}</bdi></p></div>${tag(m)}</div>
    ${seen?'<p class="success">تم تسجيل الحضور اليوم</p>':''}
    <div class="info">${details}</div>${m.note?'<p class="note">'+e(m.note)+'</p>':''}
    <div class="ops">${ops}${btn('edit','تعديل البيانات','Pencil','outline',m.id)}${m.archived?'':btn('card','بطاقة العضوية','IdCard','outline',m.id)}</div>
    <h3>سجل الاشتراك والدفعات</h3>${receipts.map(r=>`<button class="record" data-act="receipt" data-id="${r.id}"><span>${e(r.type)} ${e(r.plan)}<small>${dstr(r.day)}</small></span><b>${money(r.paid)}</b>${icon('ReceiptText',18)}</button>`).join('')}
    ${btn('archive',m.archived?'استعادة من الأرشيف':'نقل إلى الأرشيف','Archive','quiet',m.id)}`);
}
function membershipCard(m){
  const code=new NabdQR(1,0);
  code.addData(String(m.id));
  code.make();
  let squares='';
  for(let y=0;y<code.moduleCount;y++)for(let x=0;x<code.moduleCount;x++){
    if(code.isDark(y,x))squares+='M'+x+' '+y+'h1v1h-1z';
  }
  const qr=`<svg role="img" aria-label="رمز العضوية" viewBox="-4 -4 29 29" shape-rendering="crispEdges"><path fill="white" d="M-4 -4h29v29h-29z"/><path fill="black" d="${squares}"/></svg>`;
  const body=`<div class="pass"><div><img src="assets/nabd.svg" alt=""><span>${e(db.club)}</span><strong>${e(m.name)}</strong><bdi>#${m.id}</bdi></div>${qr}</div>`;
  $('#paper').innerHTML=body;
  modal('بطاقة العضوية',body+`<p class="help">افتح «تسجيل حضور» وامسح الرمز بقارئ QR موصول كلوحة مفاتيح، أو أدخل رقم العضوية واضغط Enter.</p><div class="dialogFoot">${btn('print','طباعة البطاقة','Printer','primary')}${btn('profile','ملف المشترك','','outline',m.id)}</div>`);
}
function finder(check){
  const list=q=>live().filter(m=>match(m,q)).slice(0,30).map(m=>{
    const seen=db.visits.some(v=>v.day===today&&v.mid===m.id);
    return `<div class="item">${person(m,`<bdi>#${m.id}</bdi> · <bdi>${e(m.phone)}</bdi>`)}
      ${check&&eligible(m,today)?(seen?'<span class="success">حضر اليوم</span>':btn('log','حضور','Check','primary',m.id)):tag(m)}</div>`;
  }).join('')||empty('ما لقينا مشترك بهذه البيانات');
  modal(check?'تسجيل حضور':'البحث عن مشترك',`<label class="query">${icon('Search')}<input autofocus id="quick" type="search" placeholder="الاسم، الهاتف أو رقم العضوية"></label><div id="results">${list('')}</div>`);
  $('#quick').oninput=evt=>$('#results').innerHTML=list(evt.target.value);
  $('#quick').onkeydown=evt=>{
    if(evt.key!=='Enter')return;
    evt.preventDefault();
    const exact=get(digits(evt.target.value.trim()));
    if(exact&&!exact.archived){
      if(!check||!eligible(exact,today))return profile(exact);
      return save(d=>Nabd.attend(d,exact),'تم تسجيل حضور '+exact.name);
    }
    const records=$('#results').querySelectorAll('.item');
    if(records.length===1)(records[0].querySelector('[data-act="log"]')||records[0].querySelector('.person')).click();
  };
}
function receipt(r){
  const m=get(r.mid);
  const body=`<div class="receipt">${brand}<h2>${e(db.club)}</h2><p>إيصال رقم ${r.id}${mode==='demo'?' — تجريبي':''}</p><hr>
    ${noteLine('التاريخ',dstr(r.day))}${noteLine('المشترك',e(m.name))}${noteLine('العملية',e(r.type)+' '+e(r.plan))}
    ${r.plan?noteLine('مدة الباقة',dstr(r.start)+' — '+dstr(r.end))+noteLine('قيمة الاشتراك',money(r.price)):''}
    ${noteLine('طريقة الدفع',r.paid?e(r.method):'دون دفعة')}${noteLine('المبلغ المقبوض',money(r.paid))}
    ${r.price?noteLine('المتبقي عند الإصدار',money(r.price-r.paid)):''}</div>`;
  $('#paper').innerHTML=body;
  modal('تفاصيل العملية',body+`<div class="dialogFoot">${btn('print','طباعة الإيصال','Printer','primary')}${btn('profile','ملف المشترك','','outline',m.id)}</div>`);
}
function reminder(m){
  const text=`مرحبًا ${m.name}، اشتراكك في ${db.club} ${m.end<today?'انتهى':'ينتهي'} بتاريخ ${dstr(m.end)}. لتجديد اشتراكك تواصل معنا. بنشوفك قريبًا!`;
  const phone=m.phone.replace(/\D/g,'').replace(/^07/,'9627').replace(/^00/,'');
  modal('تذكير بالاشتراك',`<p>راجع الرسالة قبل إرسالها بنفسك.</p><textarea id="message" rows="4">${e(text)}</textarea><div class="dialogFoot">${btn('copy','نسخ الرسالة','Copy','outline')}${mode==='demo'?'':`<a id="wa" target="_blank" rel="noopener noreferrer" class="primary" href="https://wa.me/${phone}?text=${encodeURIComponent(text)}">فتح واتساب</a>`}</div>`);
  if($('#wa'))$('#message').oninput=()=>$('#wa').href='https://wa.me/'+phone+'?text='+encodeURIComponent($('#message').value);
}
function download(name,content,type='application/json'){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement('a');a.href=url;a.download='nabd-'+mode+'-'+name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function csv(){
  const rows=[['الرقم','الاسم','الهاتف','الباقة','الانتهاء','الحالة','المستحق بالدينار'],...db.members.map(m=>[m.id,m.name,m.phone,m.plan,m.end,labels[state(m,today)],balance(db,m.id)/1000])];
  const safe=v=>'"'+String(v).replace(/^[\s=+@-]/,"'$&").replaceAll('"','""')+'"';
  download(today+'.csv','\uFEFF'+rows.map(row=>row.map(safe).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
let replacement=null;
$('#restore').onchange=async evt=>{
  const file=evt.target.files[0];evt.target.value='';
  if(!file)return;
  try{
    if(file.size>16*1024*1024)throw Error();
    replacement=Nabd.validate(JSON.parse(await file.text()));
    modal('استعادة نسخة',form('restore','',`<p>ستستبدل كل سجلات ${mode==='demo'?'التجربة':'النادي'} ببيانات ${e(replacement.club)} التي تضم ${replacement.members.length} مشتركًا. سيتم تنزيل نسخة من سجلاتك الحالية أولًا.</p>`,'استبدال السجلات','danger'));
  }catch{toast('الملف غير صالح أو أكبر من 16 ميغابايت',true)}
};
document.addEventListener('click',async evt=>{
  const b=evt.target.closest('[data-act]');
  if(!b||busy)return;
  const {act:a,id}=b.dataset, m=get(id);
  const confirmAction=(title,description,label,cls)=>modal(title,form(a,id,'<p>'+description+'</p>',label,cls));
  switch(a){
    case 'menu':document.body.classList.toggle('open');break;
    case 'nav':nav(id);break;
    case 'close':popup.close(); break;
    case 'new':case 'edit':case 'renew':membership(a,m);break;
    case 'find':case 'checkin':finder(a==='checkin');break;
    case 'profile':profile(m);break;
    case 'card':membershipCard(m);break;
    case 'log':await save(d=>Nabd.attend(d,m),'تم تسجيل حضور '+m.name);break;
    case 'logs':nav('attendance');logDay=id;render();break;
    case 'undo':confirmAction('إلغاء الحضور','إلغاء تسجيل حضور '+e(m.name)+' لهذا اليوم؟','إلغاء الحضور','danger');break;
    case 'archive':
      if(!m.archived&&balance(db,m.id)>0){showError('سدّد الرصيد قبل نقل المشترك للأرشيف');break}
      confirmAction('أرشيف المشتركين',m.archived?'استعادة هذا المشترك؟':'نقل '+e(m.name)+' إلى الأرشيف مع الاحتفاظ بسجلّه؟','تأكيد');break;
    case 'freeze':modal('تجميد الاشتراك',form(a,id,field('مدة التجميد بالأيام','days',7,'number','min="1" max="365"')+'<p>تعود العضوية تلقائيًا بعد انتهاء المدة وتُضاف أيام التجميد إلى الاشتراك.</p>','تأكيد التجميد'));break;
    case 'resume':confirmAction('فك التجميد','تستأنف العضوية اليوم. تحتسب أيام التجميد الفعلية فقط.','تفعيل العضوية');break;
    case 'settle':modal('تسديد رصيد '+e(m.name),form(a,id,amountInput('قيمة الدفعة (د.أ)',balance(db,m.id))+method(),'تسجيل الدفعة'));break;
    case 'receipt':receipt(db.ledger.find(r=>r.id===Number(id)));break;
    case 'print':window.print();break;
    case 'reminder':reminder(m);break;
    case 'copy':
      try{await navigator.clipboard.writeText($('#message').value);popup.close();toast('تم نسخ الرسالة')}
      catch{$('#message').select();showError('انسخ النص المحدّد يدويًا')}break;
    case 'alerts':nav('renewals');break;
    case 'filter':filter=id;cursor=0;render();break;
    case 'ledger':ledgerTab=id;cursor=0;render();break;
    case 'period':period=id;ledgerTab='paid';cursor=0;render();break;
    case 'prev':case 'next':cursor+=a==='prev'?-1:1;$('#rows').innerHTML=rows();window.scrollTo(0,0);break;
    case 'plan':{
      const p=db.plans.find(p=>p.id===Number(id));
      modal(p?'تعديل الباقة':'إضافة باقة',form(a,id,field('اسم الباقة','name',p?.name,'text','maxlength="25" autofocus')+field('عدد الأيام','days',p?.days||30,'number','min="1" max="3650"')+field('السعر (د.أ)','price',(p?.price||0)/1000,'number','min="0" step="0.001" max="1000000"'),'حفظ الباقة'));break;
    }
    case 'togglePlan':await save(d=>{const p=d.plans.find(p=>p.id===Number(id));p.disabled=!p.disabled},'تم تحديث الباقة');break;
    case 'switch':try{await loadData(mode==='demo'?'live':'demo');nav('home');toast(mode==='demo'?'بيانات العرض التجريبي':'تم فتح سجلات النادي')}catch{showError('تعذر فتح السجلات')}break;
    case 'csv':csv();break;
    case 'backup':download(today+'.json',JSON.stringify(db));break;
    case 'restore':$('#restore').click();break;
    case 'reset':confirmAction('إعادة بيانات العرض','إزالة تعديلاتك في التجربة وإرجاع البيانات الافتراضية؟','إعادة الضبط','danger');break;
  }
});
document.addEventListener('submit',async evt=>{
  evt.preventDefault();
  const f=evt.target,{form:type,id}=f.dataset;
  const v=Object.fromEntries(new FormData(f)),paid=Math.round(Number(v.paid)*1000);
  const sub=d=>d.members.find(m=>m.id===Number(id));
  const plan=d=>d.plans.find(p=>p.id===Number(v.plan));
  const edit=(fn,msg,after)=>save(d=>fn(d,sub(d)),msg,after);
  switch(type){
    case 'new':await edit(d=>Nabd.enroll(d,{...v,phone:digits(v.phone)},plan(d),paid,v.method),'تم تسجيل المشترك',m=>profile(m));break;
    case 'edit':await edit((d,m)=>Nabd.contact(d,m,{...v,phone:digits(v.phone)}),'تم تحديث البيانات',()=>profile(get(id)));break;
    case 'renew':await edit((d,m)=>Nabd.renew(d,m,plan(d),paid,v.method),'تم تجديد الاشتراك',receipt);break;
    case 'settle':await edit((d,m)=>Nabd.settle(d,m,paid,v.method),'تم تسجيل الدفعة',receipt);break;
    case 'archive':await edit((d,m)=>m.archived=!m.archived,'تم تحديث السجل');break;
    case 'freeze':await edit((d,m)=>Nabd.freeze(m,Number(v.days)),'تم تجميد الاشتراك');break;
    case 'resume':await edit((d,m)=>Nabd.resume(m),'تم تفعيل العضوية');break;
    case 'undo':await edit((d,m)=>d.visits=d.visits.filter(t=>t.day!==today||t.mid!==m.id),'تم إلغاء تسجيل الحضور');break;
    case 'plan':await edit(d=>{
      if(!v.name.trim())throw Error('اكتب اسم الباقة');
      const p=d.plans.find(p=>p.id===Number(id))||{id:Nabd.nextId(d.plans)};
      Object.assign(p,{name:v.name.trim(),price:Math.round(v.price*1000),days:Number(v.days)});
      if(!id)d.plans.push(p);
    },'تم حفظ الباقة');break;
    case 'club':await edit(d=>{
      if(!v.club.trim()||!v.manager.trim())throw Error('أدخل اسم النادي والمدير');
      d.club=v.club.trim();d.manager=v.manager.trim();
    },'تم الحفظ');break;
    case 'reset':if(mode==='demo')await edit(d=>Object.assign(d,Nabd.demo()),'تمت إعادة ضبط التجربة');break;
    case 'restore':if(replacement){download('before-restore-'+today+'.json',JSON.stringify(db));await edit(d=>Object.assign(d,replacement),'تم استرجاع النسخة')}break;
  }
});
document.addEventListener('input',evt=>{
  if(evt.target.id==='query'){term=evt.target.value;cursor=0;$('#rows').innerHTML=rows()}
});
document.addEventListener('change',evt=>{
  if(evt.target.id==='range'){range=Number(evt.target.value);$('.chart').outerHTML=chart()}
  if(evt.target.id==='logDay'){logDay=evt.target.value||today;if(logDay>today)logDay=today;cursor=0;render()}
});
document.addEventListener('keydown',evt=>{
  if(evt.key==='Escape')document.body.classList.remove('open');
  if((evt.ctrlKey||evt.metaKey)&&evt.key.toLowerCase()==='k'&&!popup.open&&db){evt.preventDefault();finder(false)}
});
function rollover(){
  if(!db||localDay()===today||busy)return;
  if(logDay===today)logDay=localDay();
  today=localDay();popup.close();render();toast('تم التحديث ليوم جديد');
}
setInterval(rollover,30000);
document.addEventListener('visibilitychange',rollover);
(async()=>{
  try{
    let initial='demo';
    try{if(localStorage.getItem(storeKey+'mode')==='live')initial='live'}catch{}
    await loadData(initial);
    render();
  }catch(err){
    console.error(err);
    blocked=true;
    alertBar('تعذّر فتح البيانات. تحقق من التخزين المحلي وأعد تحميل الصفحة. لم يتم استبدال سجلاتك.');
  }
})();
