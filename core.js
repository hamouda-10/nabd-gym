/* All calendar dates are inclusive, local, and serialized as YYYY-MM-DD.
   Monetary values are integers in fils (1 JOD = 1000 fils). */
const Nabd = (() => {
  const pad = n => String(n).padStart(2, '0');
  const localDay = (d = new Date()) => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
  const shift = (day, n) => new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10);
  const diff = (from,to) => Math.round((Date.parse(to)-Date.parse(from))/86400000);
  const phoneKey = v => v.replace(/\D/g,'').replace(/^(00962|962|0)(?=7\d{8}$)/,'');
  const validPhone = phone => /^\+?[0-9 -]{7,23}$/.test(phone) && /^\d{7,15}$/.test(phone.replace(/\D/g,''));
  const methods = ['نقدي','بطاقة','تحويل'];
  const plans = [
    {id:1,name:'شهري',days:30,price:35000},
    {id:2,name:'ثلاثة أشهر',days:90,price:90000},
    {id:3,name:'ستة أشهر',days:180,price:160000},
    {id:4,name:'سنوي',days:365,price:280000}
  ];
  const empty = () => ({version:1,club:'نادي نبض الرياضي',manager:'أحمد خالد',plans:plans.map(p=>({...p})),members:[],visits:[],ledger:[]});
  const nextId = (list,base=0) => list.reduce((max,r)=>Math.max(r.id,max),base)+1;
  const frozen = (m,day) => !!m.resume && m.resume > day;
  function status(m,day) {
    if(m.archived) return 'archived';
    if(frozen(m,day)) return 'frozen';
    const d = diff(day,m.end);
    return d<0 ? 'expired' : d<=7 ? 'soon' : 'active';
  }
  const eligible = (m,day) => ['active','soon'].includes(status(m,day));
  const balance = (db,id) => db.ledger.reduce((v,t)=>t.mid===id?v+t.price-t.paid:v,0);
  const requireValue = (ok,msg='بيانات الملف غير صالحة') => { if(!ok) throw Error(msg) };
  function contact(db,member,details) {
    const {name,phone,note=''}=details;
    requireValue(name.trim().length>=2 && name.length<=60,'اكتب اسم المشترك');
    requireValue(validPhone(phone),'تحقق من رقم الهاتف');
    requireValue(!db.members.some(x=>x.id!==member.id && phoneKey(x.phone)===phoneKey(phone)),'رقم الهاتف مسجّل بالفعل، راجع قائمة المشتركين والأرشيف');
    Object.assign(member,{name:name.trim(),phone:phone.trim(),note:note.trim()});
  }
  function enroll(db,details,plan,paid,method,day=localDay()) {
    const m={id:nextId(db.members,1000),joined:day,end:shift(day,-1)};
    contact(db,m,details);
    renew(db,m,plan,paid,method,day);
    db.members.unshift(m);
    return m;
  }
  function invoice(db,m,type,price,paid,method,day) {
    requireValue(Number.isSafeInteger(paid) && paid>=0 && paid<=price && methods.includes(method),'تحقق من قيمة الدفعة وطريقة الدفع');
    const entry={id:nextId(db.ledger),mid:m.id,day,type,price,paid,method};
    db.ledger.unshift(entry);
    return entry;
  }
  function renew(db,m,p,paid,method,day=localDay()) {
    requireValue(!frozen(m,day) && !m.archived && p && !p.disabled,'فعّل العضوية واختر باقة متاحة أولًا');
    const start=m.end<day?day:shift(m.end,1);
    const end=shift(start,p.days-1);
    const row=invoice(db,m,m.plan?'تجديد':'اشتراك',p.price,paid,method,day);
    Object.assign(row,{plan:p.name,start,end});
    // The dashboard shows the last package purchased, including advance renewals.
    Object.assign(m,{plan:p.name,planId:p.id,end});
    return row;
  }
  function settle(db,m,paid,method,day=localDay()){
    requireValue(paid>0 && paid<=balance(db,m.id),'المبلغ يتجاوز الرصيد المستحق أو يساوي صفرًا');
    const row=invoice(db,m,'تسديد',paid,paid,method,day);
    row.price=0;
    return row;
  }
  function freeze(m,days,day=localDay()) {
    requireValue(eligible(m,day) && Number.isInteger(days) && days>0 && days<=365,'اختر مدة من يوم إلى 365 يومًا لعضوية سارية');
    m.resume=shift(day,days);
    m.end=shift(m.end,days);
  }
  function resume(m,day=localDay()) {
    requireValue(frozen(m,day),'العضوية غير مجمّدة');
    m.end=shift(m.end,-diff(day,m.resume));
    delete m.resume;
  }
  function attend(db,m,now=new Date()) {
    const day=localDay(now);
    requireValue(eligible(m,day),'جدّد أو فعّل الاشتراك قبل تسجيل الحضور');
    requireValue(!db.visits.some(v=>v.mid===m.id&&v.day===day),'تم تسجيل حضور المشترك اليوم');
    db.visits.unshift({mid:m.id,day,time:pad(now.getHours())+':'+pad(now.getMinutes())});
  }
  function validate(db) {
    const id=n=>Number.isSafeInteger(n)&&n>0&&n<1e10;
    const str=(s,max=100)=>typeof s==='string'&&s.length<=max;
    const amount=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e10;
    const date=x=>str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&shift(x,0)===x;
    const list=a=>Array.isArray(a)&&new Set(a.map(x=>x.id)).size===a.length&&a.every(x=>id(x.id));
    requireValue(db.version===1&&str(db.manager,60)&&str(db.club,60)&&list(db.plans)&&list(db.members)&&list(db.ledger)&&Array.isArray(db.visits));
    const mids=new Set(db.members.map(m=>m.id)), found=new Set(), owed=new Map();
    for(const p of db.plans)requireValue(str(p.name)&&id(p.days)&&p.days<=3650&&amount(p.price));
    const phones=new Set();
    for(const m of db.members){
      requireValue(str(m.name)&&m.name.trim().length>=2&&str(m.phone,30)&&validPhone(m.phone)&&str(m.note,500)&&str(m.plan)&&id(m.planId)&&date(m.joined)&&date(m.end)&&(!m.resume||date(m.resume))&&(m.face==null||Number.isInteger(m.face)&&m.face>=0&&m.face<16));
      const key=phoneKey(m.phone);
      requireValue(!phones.has(key),'رقم هاتف مكرر في النسخة');
      phones.add(key);
    }
    for(const v of db.visits){
      const key=v.mid+'_'+v.day;
      requireValue(mids.has(v.mid)&&date(v.day)&&str(v.time)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v.time)&&!found.has(key));
      found.add(key);
    }
    for(const r of db.ledger){
      requireValue(mids.has(r.mid)&&date(r.day)&&str(r.type)&&amount(r.price)&&amount(r.paid)&&methods.includes(r.method)&&(!r.plan||str(r.plan)&&date(r.start)&&date(r.end)));
      owed.set(r.mid,(owed.get(r.mid)||0)+r.price-r.paid);
    }
    requireValue([...owed.values()].every(n=>n>=0));
    return db;
  }
  function demo(now=new Date()) {
    const db=empty(), day=localDay(now);
    const first='عمر ليث يزن خالد مالك محمد أنس عدي أمجد سامر تامر باسل آدم أحمد معاذ رامي سيف مازن حسن زيد أيهم حمزة قيس حسام عمار ياسر علي وسام كامل'.split(' ');
    const last='الخطيب العلي الحسن النجار الزعبي الحداد الدباس طه الشامي مراد العبدالله المصري العواملة القضاة الرواشدة العساف الكيلاني'.split(' ');
    let seed=257;
    function rand(n){seed=seed*16807%2147483647; return seed%n}
    for(let i=0;i<148;i++){
      const p=db.plans[[0,1,3,2,0,1][i%6]];
      const remaining=[22,3,142,-3,16,52,1,84,6,19,29,89,28,86,359,174,21,80][i]??(i%9===0?-rand(14)-1:i%11===0?rand(7):8+rand(p.days-8));
      const start=shift(day,remaining-p.days+1);
      const m={id:1148-i,joined:start,name:first[i%first.length]+' '+last[i%last.length],phone:'07000'+(10000+i*37),note:'',end:shift(start,-1)};
      if(i<15)m.face=i;
      const paid=i%13===5?p.price-15000:p.price;
      renew(db,m,p,paid,methods[rand(3)],start);
      if(i%17===4&&remaining>0&&start<=shift(day,-4))freeze(m,14,shift(day,-4));
      db.members.push(m);
    }
    db.ledger.sort((a,b)=>b.day.localeCompare(a.day));
    for(let i=0;i<30;i++){
      const dayAt=shift(day,-i), count=[48,35,62,44,52,27,38,56,32,48,38,25,31,29][i]??24+rand(41);
      const cap=i?1330:now.getHours()*60+now.getMinutes(), from=Math.min(360,Math.floor(cap*0.35));
      const available=db.members.filter(m=>m.joined<=dayAt&&eligible(m,dayAt)&&!m.resume);
      for(let j=0;j<count;j++){
        const min=Math.floor(cap-(cap-from)*j/count);
        const [m]=available.splice(!i&&j<5?0:rand(available.length),1);
        db.visits.push({mid:m.id,day:dayAt,time:pad(Math.floor(min/60))+':'+pad(min%60)});
      }
    }
    return db;
  }
  return {localDay,shift,diff,phoneKey,methods,empty,demo,nextId,status,frozen,eligible,balance,attend,invoice,renew,enroll,settle,freeze,resume,contact,validate};
})();
if (typeof module!=='undefined') module.exports=Nabd;
