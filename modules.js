const {
  localDay, shift, diff, status: state, eligible, frozen, calcBMI, bmiLabel,
  methods, currencies, planCategories, expenseCategories, productCategories,
  staffRoles, classDays, classCategories, leadSources, leadStatuses,
  registrationStatuses, userAccountStatuses,
  lockerZones, lockerStatuses, announcementTypes
} = window.Nabd;

export const escapeHTML = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const e = escapeHTML;
export const icon = (key, size = 20) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${window.glyphs[key] || ''}</svg>`;
export const btn = (a, label, symbol = '', cls = '', id = '', attrs = '') => `<button type="button" class="${cls}" data-act="${a}" data-id="${e(id)}" ${attrs}>${symbol ? icon(symbol, 18) : ''}${label}</button>`;
export const ib = (a, title, symbol, id = '', cls = '') => btn(a, '', symbol, 'square ' + cls, id, `title="${e(title)}" aria-label="${e(title)}"`);
export const dateFmt = (day, options) => {
  if (!day) return '—';
  const d = new Date(day + 'T12:00:00');
  return Number.isNaN(d.getTime()) ? day : d.toLocaleDateString('ar-EG-u-nu-latn', options);
};
export const dstr = (day, year = true) => dateFmt(day, { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
export const dayName = d => dateFmt(d, { weekday: 'long' });
export const num = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 3 });
export const money = (n, cur = 'د.أ') => `<bdi>${num(Number(n || 0) / 1000)}</bdi> <small>${e(cur)}</small>`;
export const labels = { active: 'نشط', soon: 'ينتهي قريبًا', expired: 'منتهي', frozen: 'مجمّد', archived: 'مؤرشف' };
export const empty = (label, sub = '', action = '') => `<div class="empty">${icon('ListChecks', 30)}<b>${label}</b>${sub ? `<p>${sub}</p>` : ''}${action}</div>`;
export const lineTitle = (title, actions = '', sub = '') => `<div class="sectionHead"><div><h2>${title}</h2>${sub ? '<p>' + sub + '</p>' : ''}</div><div class="actions">${actions}</div></div>`;
export const pageTitle = (title, kind, actions = '', description = '') => `<div class="innerHeading"><img src="assets/${kind}.svg" alt="">${lineTitle(title, actions, description)}</div>`;
export const initials = name => e(String(name || '؟').split(' ').filter(Boolean).slice(0, 2).map(s => s[0]).join(''));
export const portrait = (name, id = 0, photo = '') => {
  if (photo) return `<img class="face photo" src="${e(photo)}" alt="" referrerpolicy="no-referrer">`;
  const idx = Math.abs(String(id || name).split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 4;
  return `<span class="face letters f${idx}">${initials(name)}</span>`;
};
export const person = (m, sub = '') => `<button type="button" class="person" data-act="profile" data-id="${e(m.id)}">${portrait(m.name, m.memberNo || m.id)}<span><strong>${e(m.name)}</strong><small>${sub || '<bdi>#' + e(m.memberNo || '') + '</bdi>'}</small></span></button>`;
export const tag = (m, today) => `<span class="tag ${state(m, today)}">${labels[state(m, today)]}</span>`;
export const tabs = (list, current, act = 'filter') => `<div class="tabs">${Object.entries(list).map(([k, v]) => btn(act, v, '', current === k ? 'on' : '', k)).join('')}</div>`;
export const queryInput = (val, ph = 'الاسم، الهاتف أو رقم العضوية') => `<label class="query">${icon('Search', 18)}<input id="query" type="search" aria-label="بحث في القائمة" placeholder="${e(ph)}" value="${e(val)}"></label>`;

export const NAV_GROUPS = [
  {
    label: 'القيادة',
    items: [
      ['home', 'الرئيسية', 'LayoutDashboard'],
      ['registrations', 'المسجلون والطلبات', 'UserCheck'],
      ['leads', 'العملاء المحتملون', 'Target'],
      ['reports', 'التقارير والتحليلات', 'ChartNoAxesCombined']
    ]
  },
  {
    label: 'العضويات والعمليات',
    items: [
      ['members', 'المشتركون', 'Users'],
      ['attendance', 'الحضور وQR', 'ScanFace'],
      ['renewals', 'التجديدات والتنبيهات', 'CalendarClock'],
      ['plans', 'باقات الاشتراك', 'WalletCards'],
      ['classes', 'الحصص الجماعية', 'CalendarRange'],
      ['staff', 'المدربون والموظفون', 'UserCog']
    ]
  },
  {
    label: 'التدريب والخدمات',
    items: [
      ['programs', 'التدريب والتغذية', 'Dumbbell'],
      ['measurements', 'القياسات وInBody', 'Scale'],
      ['lockers', 'الخزائن والأقفال', 'Lock']
    ]
  },
  {
    label: 'المالية والمتجر',
    items: [
      ['pos', 'نقطة البيع POS', 'ShoppingCart'],
      ['finance', 'المالية والأرباح', 'Wallet'],
      ['coupons', 'أكواد الخصم', 'TicketPercent'],
      ['announcements', 'الإعلانات والعروض', 'Megaphone']
    ]
  }
];

export const PAGE_META = {
  home: ['الرئيسية', 'LayoutDashboard'],
  registrations: ['المسجلون والطلبات', 'UserCheck'],
  leads: ['العملاء المحتملون', 'Target'],
  reports: ['التقارير والتحليلات', 'ChartNoAxesCombined'],
  members: ['المشتركون', 'Users'],
  attendance: ['الحضور', 'ScanFace'],
  renewals: ['التجديدات', 'CalendarClock'],
  plans: ['الباقات', 'WalletCards'],
  classes: ['الحصص الجماعية', 'CalendarRange'],
  staff: ['المدربون والموظفون', 'UserCog'],
  programs: ['التدريب والتغذية', 'Dumbbell'],
  measurements: ['القياسات وInBody', 'Scale'],
  lockers: ['الخزائن', 'Lock'],
  pos: ['نقطة البيع', 'ShoppingCart'],
  finance: ['المالية والأرباح', 'Wallet'],
  coupons: ['أكواد الخصم', 'TicketPercent'],
  announcements: ['الإعلانات', 'Megaphone'],
  settings: ['الإعدادات', 'Settings']
};

function trackSVG() {
  return `<svg class="track" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true">
    <g stroke="#f7f2ff" stroke-width="1.1" opacity=".5" fill="none">
      ${Array.from({ length: 15 }, (_, i) => `<path d="M-60 ${45 + i * 16} Q190 ${-145 + i * 25} ${453 + i * 5} 358"/>`).join('')}
    </g>
    <path d="M-5 145L240 325M44 -20L373 320" stroke="#ddd4ff" stroke-width="55" opacity=".17"/>
  </svg>`;
}

export function renderChart(ws, today, range) {
  const days = Array.from({ length: range }, (_, i) => shift(today, i - range + 1));
  const values = days.map(d => ws.visits.filter(v => v.day === d).length);
  const total = values.reduce((a, b) => a + b, 0);
  const peak = Math.max(...values, 1), step = Math.max(1, Math.ceil(peak / 15) * 5);
  const heights = values.map(v => v / (3 * step) * 100);
  const dx = 600 / (range - 1);
  const trend = heights.reduce((path, h, i) => {
    if (!i) return 'M0 ' + (100 - h);
    return path + ' C' + (i - .58) * dx + ' ' + (100 - heights[i - 1]) + ' ' + (i - .42) * dx + ' ' + (100 - h) + ' ' + i * dx + ' ' + (100 - h);
  }, '');
  const last = Math.max(0, values.lastIndexOf(Math.max(...values)));
  return `<article class="panel chart">
    ${lineTitle('حركة الحضور', `<label class="range"><select aria-label="فترة الحضور" id="range">${[7, 14, 30].map(n => `<option ${n === range ? 'selected' : ''} value="${n}">آخر ${n} ${n === 7 ? 'أيام' : 'يومًا'}</option>`).join('')}</select>${icon('ChevronDown', 14)}</label>`)}
    <div class="total"><strong>${num(total)}</strong> زيارة</div>
    <div class="graph" dir="ltr">
      ${[0, 1, 2, 3].map(i => `<div class="rule" style="bottom:${i * 100 / 3}%"><span>${step * i}</span></div>`).join('')}
      <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="stream" x2="0" y2="1"><stop stop-color="#d4fc60" stop-opacity=".35"/><stop offset="1" stop-color="#c2f042" stop-opacity=".01"/></linearGradient></defs>
        <path d="${trend}V100H0Z" fill="url(#stream)"/>
        <path d="${trend}" stroke="var(--lime)" stroke-width="2.8" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="bars r${range}">${days.map((d, i) => `<button type="button" class="bar ${i === range - 1 ? 'current' : ''} ${i === last && values[i] > 0 ? 'high' : ''}" data-act="logs" data-id="${d}" aria-label="${dstr(d)}، ${values[i]} زيارة" style="--x:${i * 100 / (range - 1)}%;--h:${heights[i]}%;--w:${100 / (range - 1)}%">
        <b>${values[i]}</b><span>${range === 7 ? (d === today ? 'اليوم' : dayName(d)) : i === range - 1 ? 'اليوم' : i % Math.ceil(range / 6) === 0 && i < range - 2 ? Number(d.slice(-2)) : ''}</span></button>`).join('')}</div>
    </div>
  </article>`;
}

export function renderPeakHours(visits) {
  const buckets = Array.from({ length: 18 }, (_, i) => ({ h: i + 6, c: 0 })); // 06:00 -> 23:00
  for (const v of visits) {
    const h = Number(String(v.time || '').slice(0, 2));
    if (h >= 6 && h <= 23) buckets[h - 6].c++;
  }
  const max = Math.max(...buckets.map(b => b.c), 1);
  return `<div class="peak-bars" dir="ltr">${buckets.map(b => `<div class="peak-col" title="${b.h}:00 — ${b.c} زيارة"><div class="peak-fill" style="height:${Math.round(b.c / max * 100)}%"></div><span>${b.h % 3 === 0 ? b.h : ''}</span></div>`).join('')}</div>`;
}

export function renderHome(ctx) {
  const { ws, today, range, cur, live, upcoming, monthRevenue, monthExpenses, netProfit, totalDue } = ctx;
  const alerts = upcoming();
  const isZero = !ws.members.length && !ws.plans.length && !ws.staff.length && !ws.products.length;
  const checkBtn = btn('checkin', 'تسجيل حضور QR', 'ScanLine', 'outline');
  const newBtn = btn('new', 'إضافة مشترك', 'Plus', 'primary');
  const posBtn = btn('nav', 'نقطة البيع', 'ShoppingCart', 'outline', 'pos');
  const firstName = e((ws.profile.managerName || 'الكابتن').split(' ')[0]);

  const checklist = isZero ? `
    <article class="panel setup-card">
      ${lineTitle('مرحبًا بك في منصة نبض برو — المنصة جاهزة ومصفّرة بالكامل', btn('previewSite', 'معاينة الموقع العام', 'Globe', 'outline'), 'ابدأ بإعداد ناديك خطوة بخطوة ببياناتك الحقيقية.')}
      <div class="setup-grid">
        <button type="button" class="setup-step ${ws.plans.length ? 'done' : ''}" data-act="nav" data-id="plans">${icon('WalletCards', 20)}<div><strong>1. أضف باقات الاشتراك</strong><small>أو أضف الباقات الافتراضية بضغطة واحدة</small></div></button>
        <button type="button" class="setup-step ${ws.staff.length ? 'done' : ''}" data-act="nav" data-id="staff">${icon('UserCog', 20)}<div><strong>2. أضف المدربين والموظفين</strong><small>حدد التخصصات والرواتب والعمولات</small></div></button>
        <button type="button" class="setup-step ${ws.members.length ? 'done' : ''}" data-act="new">${icon('UserPlus', 20)}<div><strong>3. سجّل أول مشترك</strong><small>أصدر بطاقة QR وإيصال الدفع فورًا</small></div></button>
        <button type="button" class="setup-step ${ws.products.length ? 'done' : ''}" data-act="nav" data-id="pos">${icon('ShoppingBag', 20)}<div><strong>4. أضف منتجات المتجر</strong><small>للمبيعات السريعة من نقطة البيع POS</small></div></button>
      </div>
    </article>` : '';

  const todayVisits = ws.visits.filter(v => v.day === today);
  const occupiedLockers = ws.lockers.filter(l => l.status === 'occupied').length;
  const openLeads = ws.leads.filter(l => ['new', 'contacted', 'trial'].includes(l.status)).length;
  const lowStock = ws.products.filter(p => p.active && p.stock <= p.minStock).length;

  return `<h1 class="sr">لوحة التحكم</h1>
  <div class="overview lead">
    <section class="hero">
      ${trackSVG()}<img class="weight" src="assets/weight.svg" alt="">
      <div class="welcome">
        <span class="date">${icon('CalendarDays', 16)}${dayName(today)}، ${dstr(today)}</span>
        <h2>أهلًا، ${firstName}</h2>
        <div class="actions">${checkBtn}${newBtn}${posBtn}</div>
      </div>
    </section>
    ${renderChart(ws, today, range)}
  </div>
  ${checklist}
  <section class="metrics panel" aria-label="ملخص النادي">
    <button type="button" data-act="nav" data-id="members" class="metric"><img width="68" height="68" alt="" src="assets/members.svg"><span><span class="metricLabel">المشتركون النشطون</span><span class="metricVal">${num(live.length)}</span></span>${icon('ArrowUpLeft', 17)}</button>
    <button type="button" data-act="nav" data-id="attendance" class="metric"><img width="68" height="68" alt="" src="assets/attendance.svg"><span><span class="metricLabel">حضور اليوم</span><span class="metricVal">${num(todayVisits.length)}</span></span>${icon('ArrowUpLeft', 17)}</button>
    <button type="button" data-act="nav" data-id="renewals" class="metric"><img width="68" height="68" alt="" src="assets/renewals.svg"><span><span class="metricLabel">تنتهي خلال أسبوع</span><span class="metricVal">${num(alerts.length)}</span></span>${icon('ArrowUpLeft', 17)}</button>
    <button type="button" data-act="nav" data-id="finance" class="metric"><img width="68" height="68" alt="" src="assets/finance.svg"><span><span class="metricLabel">صافي أرباح الشهر</span><span class="metricVal">${money(netProfit, cur)}</span></span>${icon('ArrowUpLeft', 17)}</button>
  </section>
  <section class="mini-kpis">
    <button type="button" class="kpi-tile panel" data-act="nav" data-id="finance">${icon('TrendingUp', 19)}<div><small>إيرادات الشهر</small><strong>${money(monthRevenue, cur)}</strong></div></button>
    <button type="button" class="kpi-tile panel" data-act="nav" data-id="finance">${icon('TrendingDown', 19)}<div><small>مصروفات الشهر</small><strong>${money(monthExpenses, cur)}</strong></div></button>
    <button type="button" class="kpi-tile panel" data-act="nav" data-id="finance">${icon('Wallet', 19)}<div><small>الذمم المستحقة</small><strong>${money(totalDue, cur)}</strong></div></button>
    <button type="button" class="kpi-tile panel ${(ctx.newRegsCount || 0) ? 'warn' : ''}" data-act="nav" data-id="registrations">${icon('UserCheck', 19)}<div><small>طلبات تسجيل جديدة</small><strong>${num(ctx.newRegsCount || 0)}</strong></div></button>
    <button type="button" class="kpi-tile panel" data-act="nav" data-id="leads">${icon('Target', 19)}<div><small>عملاء محتملون</small><strong>${num(openLeads)}</strong></div></button>
    <button type="button" class="kpi-tile panel ${lowStock ? 'warn' : ''}" data-act="nav" data-id="pos">${icon('Package', 19)}<div><small>تنبيه مخزون منخفض</small><strong>${num(lowStock)}</strong></div></button>
  </section>
  <div class="overview detail">
    <article class="panel tablePanel">${lineTitle('أحدث المشتركين', btn('nav', 'عرض الكل' + icon('ArrowLeft', 16), '', 'textLink', 'members'))}${renderMembersTable(live.slice(0, 6), today, cur, true)}</article>
    <article class="panel urgent">${lineTitle(`تجديدات قريبة <b class="count">${alerts.length}</b>`, btn('nav', 'عرض الكل' + icon('ArrowLeft', 16), '', 'textLink', 'renewals'))}${renderRenewRows(alerts.slice(0, 6), today)}</article>
  </div>
  <div class="duo">
    <article class="panel recent">${lineTitle('آخر الحاضرين اليوم', btn('nav', 'عرض الكل' + icon('ArrowLeft', 16), '', 'textLink', 'attendance'))}<div class="recentGrid">${renderVisitRows(todayVisits.slice(0, 6), ws, today, false)}</div></article>
    <article class="panel">${lineTitle('ساعات الذروة', `<small>${num(ws.visits.length)} إجمالي الزيارات</small>`)}${renderPeakHours(ws.visits)}</article>
  </div>`;
}

export function renderMembersTable(ms, today, cur, compact = false) {
  if (!ms.length) return empty('لا يوجد مشتركون في هذه القائمة', 'اضغط «إضافة مشترك» لتسجيل أول عضو وإصدار بطاقته.', btn('new', 'إضافة مشترك', 'Plus', 'primary'));
  return `<div class="gridTable ${compact ? 'mini' : ''}"><div class="trow thead"><span>المشترك</span>${compact ? '' : '<span class="col-phone">الهاتف</span>'}<span class="col-plan">الباقة</span><span class="col-date">تاريخ الانتهاء</span><span>الحالة</span>${compact ? '' : '<span class="col-due">المستحق</span>'}<span></span></div>
  ${ms.map(m => `<div class="trow entry" data-act="profile" data-id="${e(m.id)}">${person(m)}${compact ? '' : `<bdi class="col-phone">${e(m.phone)}</bdi>`}<span class="col-plan">${e(m.planName || '—')}</span><span class="col-date">${dstr(m.end, !compact)}</span><span>${tag(m, today)}</span>${compact ? '' : '<span class="col-due">' + money(m.balanceDue || 0, cur) + '</span>'}${ib('profile', 'إدارة اشتراك ' + m.name, 'Ellipsis', m.id)}</div>`).join('')}</div>`;
}

export function renderVisitRows(vs, ws, today, full = false) {
  if (!vs.length) return empty('لا يوجد حضور مسجّل');
  return vs.map(v => {
    const m = ws.members.find(x => x.id === v.memberId) || { id: v.memberId, name: v.memberName, memberNo: v.memberNo, phone: '' };
    return `<div class="item">${person(m, full && m.phone ? e(m.phone) : 'سجّل الحضور')}<span class="time">${icon('Clock3', 16)}<bdi>${e(v.time)}</bdi></span>${full && v.day === today ? ib('undo', 'إلغاء حضور اليوم', 'RotateCcw', v.id) : ''}</div>`;
  }).join('');
}

export function renderRenewRows(ms, today) {
  if (!ms.length) return empty('لا توجد تجديدات مطلوبة حاليًا');
  return ms.map(m => {
    const left = diff(today, m.end);
    return `<div class="item renew">${person(m, dstr(m.end))}<span class="days">${left < 0 ? 'انتهى منذ ' + Math.abs(left) + ' ي' : left === 0 ? 'اليوم' : left === 1 ? 'غدًا' : left === 2 ? 'بعد يومين' : 'بعد ' + left + ' أيام'}</span>
      ${ib('reminder', 'تذكير بالتجديد', 'MessageCircle', m.id)}${btn('renew', 'تجديد', '', 'outline', m.id)}</div>`;
  }).join('');
}

export function renderMembersPage(ctx, pagedRows) {
  const { ws, today, filter, term, live } = ctx;
  const counts = { all: 0, ...Object.fromEntries(Object.keys(labels).map(k => [k, 0])) };
  for (const m of ws.members) {
    counts[state(m, today)]++;
    if (!m.archived) counts.all++;
  }
  const sections = Object.fromEntries(Object.entries({ all: 'الكل', ...labels }).map(([k, title]) => [k, `${title} <span>${counts[k]}</span>`]));
  return pageTitle('سجل المشتركين', 'members', btn('csvMembers', 'تصدير CSV', 'Download', 'outline') + btn('new', 'إضافة مشترك', 'Plus', 'primary'), live.length + ' مشتركًا نشطًا في السجل') +
    `<article class="panel listings"><div class="barTools">${queryInput(term)}${tabs(sections, filter)}</div><div id="rows">${pagedRows}</div></article>`;
}

export function renderAttendancePage(ctx, pagedRows) {
  const { ws, today, logDay, term } = ctx;
  const end = logDay > shift(today, -7) ? today : logDay;
  const week = Array.from({ length: 7 }, (_, i) => shift(end, i - 6));
  const counts = week.map(d => ws.visits.filter(v => v.day === d).length);
  const max = Math.max(...counts, 1);
  const strip = `<div class="panel week">${week.map((d, i) => `<button type="button" data-act="logs" data-id="${d}" class="${d === logDay ? 'chosen' : ''}" aria-pressed="${d === logDay}">
    <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" stroke="currentColor" opacity=".12" stroke-width="4" fill="none"/>
    <circle cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${counts[i] * 100 / max} 100" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none" transform="rotate(-90 20 20)"/></svg>
    <span><small>${d === today ? 'اليوم' : dayName(d)} <bdi>${+d.slice(-2)}</bdi></small><strong>${counts[i]}</strong></span>
  </button>`).join('')}</div>`;
  return pageTitle('سجل الحضور ومحطة QR', 'attendance', btn('kiosk', 'وضع شاشة الاستقبال QR', 'Maximize2', 'outline') + btn('checkin', 'تسجيل حضور', 'ScanLine', 'primary'), ws.visits.filter(v => v.day === logDay).length + ' زيارة يوم ' + dstr(logDay)) + strip +
    `<article class="panel listings"><div class="barTools">${queryInput(term)}<input type="date" id="logDay" aria-label="التاريخ" max="${today}" value="${logDay}"></div><div id="rows">${pagedRows}</div></article>`;
}

export function renderRenewalsPage(ctx, pagedRows) {
  const { ws, today, filter, term } = ctx;
  const bdays = ws.members.filter(m => !m.archived && m.birthDate && m.birthDate.slice(5) === today.slice(5));
  return pageTitle('متابعة الاشتراكات والتنبيهات', 'renewals', `<span class="date">${icon('CalendarDays', 16)}${dayName(today)}، ${dstr(today)}</span>`, 'المنتهية، القريبة من الانتهاء، المجمّدة، وأعياد الميلاد اليوم') +
    (bdays.length ? `<article class="panel bday-bar">${icon('Cake', 22)}<div><strong>أعياد ميلاد اليوم:</strong> ${bdays.map(m => e(m.name)).join('، ')}</div></article>` : '') +
    `<article class="panel listings"><div class="barTools">${queryInput(term)}${tabs({ all: 'تنتهي قريبًا', expired: 'منتهية', frozen: 'مجمّدة' }, filter)}</div><div id="rows">${pagedRows}</div></article>`;
}

export function renderPlansPage(ctx) {
  const { ws, today, cur } = ctx;
  const cards = ws.plans.map((p, i) => `
    <article class="panel plan tier${i % 4} ${p.disabled ? 'inactive' : ''}">
      <div class="line"><span class="pack"><img src="assets/members.svg" alt=""></span><div class="actions">${p.showPublic ? `<span class="tag active">عامة</span>` : ''}${ib('plan', 'تعديل الباقة', 'Pencil', p.id)}</div></div>
      <small class="plan-cat">${e(p.category || 'صالة رياضية')}</small>
      <h2>${e(p.name)}</h2>
      <p>${p.days} يوم${p.maxFreezeDays ? ' · تجميد حتى ' + p.maxFreezeDays + ' ي' : ''}${p.visitsLimit ? ' · ' + p.visitsLimit + ' زيارة' : ' · دخول مفتوح'}</p>
      <strong>${money(p.price, cur)}</strong>
      ${p.description ? `<p class="plan-desc">${e(p.description)}</p>` : ''}
      <hr>
      <div class="line"><span>${p.disabled ? 'موقوفة' : ws.members.filter(m => !m.archived && m.planId === p.id && eligible(m, today)).length + ' اشتراك سارٍ'}</span>
        <div class="actions">${btn('togglePlan', p.disabled ? 'تفعيل' : 'إيقاف', '', 'outline', p.id)}${ib('deletePlan', 'حذف الباقة', 'Trash2', p.id)}</div>
      </div>
    </article>`).join('');
  return pageTitle('باقات الاشتراك', 'members', (!ws.plans.length ? btn('seedStarterPlans', 'إضافة 4 باقات جاهزة', 'Sparkles', 'outline') : '') + btn('plan', 'إضافة باقة', 'Plus', 'primary'), 'الباقات المفعّل لها «عرض في الموقع العام» تظهر مباشرة لزوار الموقع.') +
    (ws.plans.length ? `<div class="packs">${cards}</div>` : `<div class="panel">${empty('لا توجد باقات اشتراك بعد', 'أضف باقاتك الخاصة أو استخدم الباقات الأساسية القابلة للتعديل.', `<div class="actions">${btn('seedStarterPlans', 'إضافة 4 باقات قياسية', 'Sparkles', 'outline')}${btn('plan', 'إنشاء باقة مخصصة', 'Plus', 'primary')}</div>`)}</div>`);
}

export function renderLeadsPage(ctx) {
  const { ws, filter, term } = ctx;
  const counts = { all: ws.leads.length };
  for (const k of Object.keys(leadStatuses)) counts[k] = ws.leads.filter(l => l.status === k).length;
  const list = ws.leads.filter(l => (filter === 'all' || l.status === filter) && (!term || (l.name + ' ' + l.phone + ' ' + (l.interest || '')).toLowerCase().includes(term.toLowerCase())));
  const tabMap = { all: `الكل <span>${counts.all}</span>`, ...Object.fromEntries(Object.entries(leadStatuses).map(([k, v]) => [k, `${v} <span>${counts[k]}</span>`])) };
  return pageTitle('العملاء المحتملون (CRM)', 'members', btn('lead', 'إضافة عميل محتمل', 'Plus', 'primary'), 'تتبّع الاستفسارات والحصص التجريبية وحوّلها إلى اشتراكات فعلية.') +
    `<article class="panel listings"><div class="barTools">${queryInput(term, 'ابحث بالاسم أو الهاتف أو الاهتمام')}${tabs(tabMap, filter)}</div>
    ${list.length ? list.map(l => `
      <div class="item lead-row">
        <div class="person">${portrait(l.name, l.id)}<span><strong>${e(l.name)}</strong><small><bdi>${e(l.phone)}</bdi> · ${e(l.source || '—')}${l.interest ? ' · ' + e(l.interest) : ''}</small></span></div>
        <span class="tag lead-${e(l.status)}">${leadStatuses[l.status] || l.status}</span>
        ${l.followUpDay ? `<small class="days">${icon('CalendarDays', 14)}${dstr(l.followUpDay, false)}</small>` : ''}
        <div class="actions">
          ${l.status !== 'converted' ? btn('convertLead', 'تحويل لمشترك', 'UserPlus', 'outline', l.id) : ''}
          ${ib('waLead', 'واتساب', 'MessageCircle', l.id)}
          ${ib('lead', 'تعديل', 'Pencil', l.id)}
          ${ib('deleteLead', 'حذف', 'Trash2', l.id)}
        </div>
      </div>`).join('') : empty('لا يوجد عملاء محتملون', 'سجّل استفسارات إنستغرام وواتساب والزيارات المباشرة لمتابعتها بسهولة.')}
    </article>`;
}

export function renderStaffPage(ctx) {
  const { ws, cur } = ctx;
  return pageTitle('المدربون والموظفون', 'members', btn('staff', 'إضافة موظف / مدرب', 'Plus', 'primary'), ws.staff.filter(s => s.active).length + ' موظفًا نشطًا في الفريق') +
    (ws.staff.length ? `<div class="packs">${ws.staff.map(s => {
      const assigned = ws.members.filter(m => !m.archived && m.trainerId === s.id).length;
      const clsCount = ws.classes.filter(c => c.trainerId === s.id).length;
      return `<article class="panel plan ${s.active ? '' : 'inactive'}">
        <div class="line">${portrait(s.name, s.id)}<div class="actions">${s.showPublic ? '<span class="tag active">بالموقع</span>' : ''}${ib('staff', 'تعديل', 'Pencil', s.id)}${ib('deleteStaff', 'حذف', 'Trash2', s.id)}</div></div>
        <h2>${e(s.name)}</h2>
        <p>${e(s.role)}${s.specialty ? ' · ' + e(s.specialty) : ''}</p>
        ${s.phone ? `<small><bdi>${e(s.phone)}</bdi></small>` : ''}
        <hr>
        <div class="line"><span>الراتب: <b>${money(s.salary || 0, cur)}</b></span><span>عمولة: <b>${num(s.commission || 0)}%</b></span></div>
        <div class="line"><small>${assigned} مشترك مسند</small><small>${clsCount} حصة</small></div>
      </article>`;
    }).join('')}</div>` : `<div class="panel">${empty('لا يوجد مدربون أو موظفون بعد', 'أضف فريق النادي لربطهم بالحصص والمشتركين والعمولات.', btn('staff', 'إضافة أول مدرب', 'Plus', 'primary'))}</div>`);
}

export function renderClassesPage(ctx) {
  const { ws, cur, filter } = ctx;
  const list = ws.classes.filter(c => filter === 'all' || c.dayOfWeek === filter);
  const tabMap = { all: 'كل الأيام', ...Object.fromEntries(classDays.map(d => [d, d])) };
  return pageTitle('جدول الحصص الجماعية', 'attendance', btn('gymClass', 'إضافة حصة', 'Plus', 'primary'), ws.classes.length + ' حصة أسبوعية') +
    `<article class="panel listings"><div class="barTools">${tabs(tabMap, filter)}</div>
    ${list.length ? `<div class="packs pad-grid">${list.map(c => {
      const count = Array.isArray(c.enrolledIds) ? c.enrolledIds.length : 0;
      const pct = Math.min(100, Math.round(count / Math.max(1, c.capacity) * 100));
      return `<article class="panel class-card">
        <div class="line"><span class="tag frozen">${e(c.dayOfWeek)}</span><bdi class="time">${icon('Clock3', 15)}${e(c.startTime)} · ${c.durationMin} د</bdi></div>
        <h3>${e(c.name)}</h3>
        <p>${e(c.category || 'لياقة')}${c.trainerName ? ' · ' + e(c.trainerName) : ''}${c.room ? ' · ' + e(c.room) : ''}</p>
        <div class="cap-bar"><i style="width:${pct}%"></i></div>
        <div class="line"><small>${count} / ${c.capacity} محجوز</small><b>${c.price ? money(c.price, cur) : 'مشمولة بالاشتراك'}</b></div>
        <div class="actions">${btn('enrollClass', 'المسجلون', 'Users', 'outline', c.id)}${ib('gymClass', 'تعديل', 'Pencil', c.id)}${ib('deleteClass', 'حذف', 'Trash2', c.id)}</div>
      </article>`;
    }).join('')}</div>` : empty('لا توجد حصص في هذا اليوم', 'أنشئ حصصًا جماعية واعرضها في جدول النادي العام.')}</article>`;
}

export function renderProgramsPage(ctx) {
  const { ws, filter } = ctx;
  const list = ws.programs.filter(p => filter === 'all' || p.kind === filter);
  return pageTitle('البرامج التدريبية والتغذية', 'weight', btn('program', 'إضافة برنامج', 'Plus', 'primary'), 'صمّم خطط تمرين وجداول غذائية قابلة للإسناد للمشتركين والطباعة.') +
    `<article class="panel listings"><div class="barTools">${tabs({ all: 'الكل', workout: 'تدريب وتمارين', nutrition: 'تغذية ووجبات' }, filter)}</div>
    ${list.length ? `<div class="packs pad-grid">${list.map(p => `
      <article class="panel class-card">
        <div class="line"><span class="tag ${p.kind === 'nutrition' ? 'active' : 'frozen'}">${p.kind === 'nutrition' ? 'تغذية' : 'تدريب'}</span><small>${e(p.level || p.goal || '')}</small></div>
        <h3>${e(p.title)}</h3>
        ${p.kind === 'nutrition' && p.calories ? `<div class="macro-row"><span>${p.calories} سعرة</span><span>P ${p.protein || 0}g</span><span>C ${p.carbs || 0}g</span><span>F ${p.fats || 0}g</span></div>` : ''}
        <p class="prog-preview">${e(p.content.slice(0, 150))}${p.content.length > 150 ? '…' : ''}</p>
        <div class="line"><small>${(p.assignedMemberIds || []).length} مشترك</small><div class="actions">${ib('printProgram', 'طباعة', 'Printer', p.id)}${ib('assignProgram', 'إسناد لمشترك', 'UserPlus', p.id)}${ib('program', 'تعديل', 'Pencil', p.id)}${ib('deleteProgram', 'حذف', 'Trash2', p.id)}</div></div>
      </article>`).join('')}</div>` : empty('لا توجد برامج تدريبية أو غذائية بعد', 'أضف خطة تمرين أو نظامًا غذائيًا واطبعه للمشترك مباشرة.')}</article>`;
}

export function renderMeasurementsPage(ctx) {
  const { ws, term } = ctx;
  const list = ws.measurements.filter(x => !term || x.memberName.toLowerCase().includes(term.toLowerCase()));
  return pageTitle('القياسات وتقدم الأعضاء (InBody)', 'attendance', btn('measurement', 'إضافة قياس جديد', 'Plus', 'primary'), 'متابعة الوزن، الدهون، العضلات، ومؤشر كتلة الجسم BMI.') +
    `<div class="duo">
      <article class="panel listings"><div class="barTools">${queryInput(term, 'ابحث باسم المشترك')}</div>
        ${list.length ? list.map(x => `
          <div class="item">
            <div class="person">${portrait(x.memberName, x.memberId)}<span><strong>${e(x.memberName)}</strong><small>${dstr(x.day)} · دهون ${x.bodyFat || '—'}% · عضل ${x.muscleMass || '—'} كجم</small></span></div>
            <div class="meas-nums"><b>${x.weight} كجم</b><small>BMI ${x.bmi || calcBMI(x.weight, x.height)} (${bmiLabel(x.bmi || calcBMI(x.weight, x.height))})</small></div>
            ${ib('deleteMeasurement', 'حذف', 'Trash2', x.id)}
          </div>`).join('') : empty('لا توجد قياسات مسجّلة بعد', 'سجّل أول قياس InBody لمتابعة تطور المشتركين.')}
      </article>
      <article class="panel pad">
        ${lineTitle('حاسبة BMI والسعرات والماكروز')}
        <form id="appCalcForm">
          <div class="pair">
            <label class="field">الوزن (كجم)<input name="weight" type="number" min="25" max="300" step="0.5" value="75" required></label>
            <label class="field">الطول (سم)<input name="height" type="number" min="100" max="240" value="175" required></label>
          </div>
          <div class="pair">
            <label class="field">العمر<input name="age" type="number" min="12" max="100" value="25" required></label>
            <label class="field">الجنس<select name="gender"><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
          </div>
          <div class="pair">
            <label class="field">النشاط<select name="activity"><option value="1.2">خامل</option><option value="1.375">خفيف</option><option value="1.55" selected>متوسط</option><option value="1.725">عالي</option><option value="1.9">محترف</option></select></label>
            <label class="field">الهدف<select name="goal"><option value="cut">تنشيف</option><option value="maintain" selected>تثبيت</option><option value="bulk">تضخيم</option></select></label>
          </div>
          <button type="submit" class="primary">${icon('Calculator', 18)}احسب</button>
        </form>
        <div id="appCalcOut" class="calc-result"></div>
      </article>
    </div>`;
}

export function renderLockersPage(ctx) {
  const { ws, cur, filter } = ctx;
  const list = ws.lockers.filter(l => filter === 'all' || l.status === filter);
  const avail = ws.lockers.filter(l => l.status === 'available').length;
  const occ = ws.lockers.filter(l => l.status === 'occupied').length;
  return pageTitle('إدارة الخزائن والأقفال', 'members', btn('locker', 'إضافة خزانة', 'Plus', 'primary'), `${avail} متاحة · ${occ} محجوزة · ${ws.lockers.length} إجمالي`) +
    `<article class="panel listings"><div class="barTools">${tabs({ all: 'الكل', available: 'متاحة', occupied: 'محجوزة', maintenance: 'صيانة' }, filter)}</div>
    ${list.length ? `<div class="locker-grid">${list.map(l => `
      <div class="locker-tile st-${l.status}">
        <div class="line"><strong>#${e(l.number)}</strong><span class="tag ${l.status === 'available' ? 'active' : l.status === 'occupied' ? 'soon' : 'expired'}">${lockerStatuses[l.status]}</span></div>
        <small>${e(l.zone)}</small>
        ${l.memberName ? `<b class="locker-owner">${e(l.memberName)}</b>` : '<span class="muted-txt">فارغة</span>'}
        ${l.monthlyFee ? `<small>${money(l.monthlyFee, cur)} / شهر</small>` : ''}
        <div class="actions">
          ${l.status === 'occupied' ? btn('releaseLocker', 'إخلاء', '', 'outline', l.id) : btn('assignLocker', 'تخصيص', '', 'outline', l.id)}
          ${ib('locker', 'تعديل', 'Pencil', l.id)}${ib('deleteLocker', 'حذف', 'Trash2', l.id)}
        </div>
      </div>`).join('')}</div>` : empty('لا توجد خزائن مسجّلة بعد', 'أضف أرقام الخزائن (رجالي/نسائي/VIP) لمتابعة تأجيرها.')}</article>`;
}

export function renderPOSPage(ctx) {
  const { ws, cur, cart, posCategory, term } = ctx;
  const cats = { all: 'الكل', ...Object.fromEntries(productCategories.map(c => [c, c])) };
  const items = ws.products.filter(p => (posCategory === 'all' || p.category === posCategory) && (!term || (p.name + ' ' + (p.sku || '')).toLowerCase().includes(term.toLowerCase())));
  const cartRows = Object.entries(cart).map(([pid, qty]) => {
    const p = ws.products.find(x => x.id === pid);
    return p ? { p, qty, sum: p.salePrice * qty } : null;
  }).filter(Boolean);
  const subtotal = cartRows.reduce((a, r) => a + r.sum, 0);

  return pageTitle('نقطة البيع والمتجر (POS)', 'finance', btn('product', 'إضافة منتج للمخزون', 'Plus', 'primary'), ws.products.length + ' منتجًا في المخزون') +
    `<div class="pos-layout">
      <article class="panel listings">
        <div class="barTools">${queryInput(term, 'ابحث بالاسم أو رمز SKU')}${tabs(cats, posCategory, 'posCat')}</div>
        ${items.length ? `<div class="pos-grid">${items.map(p => `
          <div class="pos-item ${!p.active || p.stock <= 0 ? 'out' : ''}">
            <div class="line"><small>${e(p.category)}</small><span class="tag ${p.stock <= 0 ? 'expired' : p.stock <= p.minStock ? 'soon' : 'active'}">مخزون ${p.stock}</span></div>
            <strong>${e(p.name)}</strong>
            <div class="pos-price">${money(p.salePrice, cur)}</div>
            <div class="actions">
              ${btn('addToCart', p.stock > 0 && p.active ? 'أضف للسلة' : 'غير متاح', 'Plus', 'primary', p.id, (!p.active || p.stock <= 0) ? 'disabled' : '')}
              ${ib('product', 'تعديل', 'Pencil', p.id)}${ib('deleteProduct', 'حذف', 'Trash2', p.id)}
            </div>
          </div>`).join('')}</div>` : empty('لا توجد منتجات في المتجر بعد', 'أضف المكملات والمشروبات والتذاكر اليومية لبدء البيع السريع.', btn('product', 'إضافة أول منتج', 'Plus', 'primary'))}
      </article>
      <aside class="panel pos-cart">
        ${lineTitle('سلة البيع', cartRows.length ? btn('clearCart', 'تفريغ', 'Trash2', 'textLink') : '')}
        ${cartRows.length ? `
          <div class="cart-list">${cartRows.map(({ p, qty, sum }) => `
            <div class="cart-row">
              <div><strong>${e(p.name)}</strong><small>${money(p.salePrice, cur)}</small></div>
              <div class="qty-box">${ib('cartDec', 'إنقاص', 'Minus', p.id)}<b>${qty}</b>${ib('cartInc', 'زيادة', 'Plus', p.id)}</div>
              <b>${money(sum, cur)}</b>
            </div>`).join('')}
          </div>
          <hr>
          <form data-form="posCheckout" class="pos-checkout">
            <label class="field">المشترك (اختياري)<select name="memberId"><option value="">عميل عابر</option>${ws.members.filter(m => !m.archived).map(m => `<option value="${e(m.id)}">${e(m.name)} (#${m.memberNo})</option>`).join('')}</select></label>
            <div class="pair">
              <label class="field">طريقة الدفع<select name="method">${methods.map(k => `<option value="${k}">${k}</option>`).join('')}</select></label>
              <label class="field">كود خصم<input id="posCoupon" name="coupon" placeholder="اختياري" dir="ltr"></label>
            </div>
            <div id="posQuote" class="pos-quote-box">
              <div class="line pos-total"><span>الإجمالي</span><strong>${money(subtotal, cur)}</strong></div>
            </div>
            <button type="submit" class="primary">${icon('Check', 18)}إتمام البيع وإصدار إيصال</button>
          </form>
        ` : empty('السلة فارغة', 'اضغط على أي منتج لإضافته إلى الفاتورة.')}
      </aside>
    </div>`;
}

export function renderFinancePage(ctx, pagedRows) {
  const { ws, today, cur, period, ledgerTab, term } = ctx;
  const inPeriod = d => period === 'all' || (period === 'year' ? d.startsWith(today.slice(0, 4)) : period === 'month' ? d.startsWith(today.slice(0, 7)) : d === today);
  const incEntries = ws.ledger.filter(t => inPeriod(t.day));
  const expEntries = ws.expenses.filter(x => inPeriod(x.day));
  const paid = incEntries.reduce((a, t) => a + (t.paid || 0), 0);
  const exp = expEntries.reduce((a, x) => a + (x.amount || 0), 0);
  const net = paid - exp;
  const due = ws.members.reduce((a, m) => a + (m.balanceDue || 0), 0);
  const margin = paid > 0 ? Math.round((net / paid) * 100) : 0;

  const byMethod = methods.map(method => ({ method, sum: incEntries.reduce((a, t) => a + (t.method === method ? (t.paid || 0) : 0), 0) }));
  const split = `<div class="panel sources">${byMethod.map(({ method, sum }, i) => `<div class="methodSum"><span>${icon(['Banknote', 'CreditCard', 'Landmark'][i], 18)}${method}</span><b>${money(sum, cur)}</b><div><i style="width:${paid ? 100 * sum / paid : 0}%"></i></div></div>`).join('')}</div>`;

  return pageTitle('المالية والأرباح والمصروفات', 'finance', btn('csvFinance', 'تصدير CSV', 'Download', 'outline') + btn('expense', 'تسجيل مصروف', 'Plus', 'primary')) +
    `<div class="bar-plain">${tabs({ today: 'اليوم', month: 'هذا الشهر', year: 'هذا العام', all: 'كل الفترات' }, period, 'period')}</div>
    <div class="fin-grid">
      <div class="panel summary"><span>إجمالي المقبوضات</span><b>${money(paid, cur)}</b></div>
      <div class="panel summary exp"><span>إجمالي المصروفات</span><b>${money(exp, cur)}</b></div>
      <div class="panel summary net"><span>صافي الربح (${margin}%)</span><b>${money(net, cur)}</b></div>
      <div class="panel summary"><span>الذمم المستحقة (الكل)</span><b>${money(due, cur)}</b></div>
    </div>${split}
    <article class="panel listings"><div class="barTools">${queryInput(term, 'ابحث بالاسم أو الوصف')}${tabs({ paid: 'المقبوضات', expenses: 'المصروفات', due: 'الذمم كاملة' }, ledgerTab, 'ledger')}</div><div id="rows">${pagedRows}</div></article>`;
}

export function renderCouponsPage(ctx) {
  const { ws, cur, today } = ctx;
  return pageTitle('أكواد الخصم والعروض', 'finance', btn('coupon', 'إنشاء كود خصم', 'Plus', 'primary'), 'تُطبّق الأكواد تلقائيًا عند تسجيل الاشتراكات والتجديد ونقطة البيع POS.') +
    `<article class="panel listings">
    ${ws.coupons.length ? ws.coupons.map(c => {
      const expired = c.expiryDay && c.expiryDay < today;
      return `<div class="item">
        <div class="person"><span class="coupon-badge">${e(c.code)}</span><span><strong>${c.kind === 'percent' ? c.value + '%' : money(c.value, cur)}</strong><small>${c.expiryDay ? 'ينتهي ' + dstr(c.expiryDay) : 'بدون تاريخ انتهاء'}</small></span></div>
        <span class="days">استُخدم ${c.usedCount || 0} / ${c.maxUses || '∞'}</span>
        <span class="tag ${!c.active || expired ? 'expired' : 'active'}">${!c.active ? 'موقوف' : expired ? 'منتهي' : 'فعال'}</span>
        <div class="actions">${btn('toggleCoupon', c.active ? 'إيقاف' : 'تفعيل', '', 'outline', c.id)}${ib('deleteCoupon', 'حذف', 'Trash2', c.id)}</div>
      </div>`;
    }).join('') : empty('لا توجد أكواد خصم بعد', 'أنشئ كود خصم مثل WELCOME10 لتحفيز الاشتراكات الجديدة.')}
    </article>`;
}

export function renderAnnouncementsPage(ctx) {
  const { ws } = ctx;
  return pageTitle('الإعلانات والعروض الداخلية والعامة', 'renewals', btn('announcement', 'إضافة إعلان', 'Plus', 'primary'), 'أدر العروض والتنبيهات الموسمية والفعاليات الخاصة بالنادي.') +
    `<article class="panel listings">
    ${ws.announcements.length ? ws.announcements.map(a => `
      <div class="item ann-row">
        <div>
          <div class="actions"><span class="tag ${a.type === 'offer' ? 'active' : a.type === 'event' ? 'frozen' : 'soon'}">${announcementTypes[a.type] || a.type}</span>${a.pinned ? '<span class="tag active">مثبّت</span>' : ''}${a.showPublic ? '<span class="tag frozen">عام</span>' : ''}<small>${dstr(a.day)}</small></div>
          <h3>${e(a.title)}</h3>
          ${a.body ? `<p>${e(a.body)}</p>` : ''}
        </div>
        <div class="actions">${ib('announcement', 'تعديل', 'Pencil', a.id)}${ib('deleteAnnouncement', 'حذف', 'Trash2', a.id)}</div>
      </div>`).join('') : empty('لا توجد إعلانات بعد', 'أنشئ إعلانًا أو عرضًا موسميًا ليظهر لإدارتك ولزوار الموقع.')}
    </article>`;
}

export function renderReportsPage(ctx) {
  const { ws, today, cur } = ctx;
  const activeCount = ws.members.filter(m => !m.archived && eligible(m, today)).length;
  const totalLive = ws.members.filter(m => !m.archived).length;
  const retention = totalLive ? Math.round((activeCount / totalLive) * 100) : 0;
  const totalIncome = ws.ledger.reduce((a, t) => a + (t.paid || 0), 0);
  const totalExp = ws.expenses.reduce((a, x) => a + (x.amount || 0), 0);
  const arpu = totalLive ? Math.round(totalIncome / totalLive) : 0;

  const visitCounts = new Map();
  for (const v of ws.visits) visitCounts.set(v.memberId, (visitCounts.get(v.memberId) || 0) + 1);
  const topMembers = [...visitCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([id, c]) => ({ m: ws.members.find(x => x.id === id), c })).filter(x => x.m);

  const byExpCat = expenseCategories.map(cat => ({
    cat,
    sum: ws.expenses.filter(x => x.category === cat).reduce((a, x) => a + (x.amount || 0), 0)
  })).filter(x => x.sum > 0).sort((a, b) => b.sum - a.sum);

  const statusCounts = Object.keys(labels).map(k => ({
    k, label: labels[k], c: ws.members.filter(m => state(m, today) === k).length
  }));

  // 6 months P&L (setDate(1) first so months with 31 days never skip February)
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(today + 'T12:00:00');
    d.setDate(1);
    d.setMonth(d.getMonth() - (5 - i));
    const ym = d.toISOString().slice(0, 7);
    const inc = ws.ledger.filter(t => t.day.startsWith(ym)).reduce((a, t) => a + (t.paid || 0), 0);
    const exp = ws.expenses.filter(x => x.day.startsWith(ym)).reduce((a, x) => a + (x.amount || 0), 0);
    return { ym, label: d.toLocaleDateString('ar-EG-u-nu-latn', { month: 'short' }), inc, exp };
  });
  const maxM = Math.max(...months.flatMap(m => [m.inc, m.exp]), 1);

  return pageTitle('التقارير والتحليلات التنفيذية', 'finance', btn('printReport', 'طباعة التقرير', 'Printer', 'outline') + btn('csvAll', 'تصدير البيانات', 'Download', 'primary')) +
    `<div class="fin-grid">
      <div class="panel summary"><span>نسبة الاحتفاظ بالمشتركين</span><b>${retention}%</b></div>
      <div class="panel summary"><span>متوسط العائد لكل مشترك</span><b>${money(arpu, cur)}</b></div>
      <div class="panel summary"><span>إجمالي الإيرادات التراكمي</span><b>${money(totalIncome, cur)}</b></div>
      <div class="panel summary net"><span>صافي الربح التراكمي</span><b>${money(totalIncome - totalExp, cur)}</b></div>
    </div>
    <div class="duo">
      <article class="panel pad">
        ${lineTitle('مقارنة الإيرادات والمصروفات (6 أشهر)')}
        <div class="pl-chart">${months.map(m => `
          <div class="pl-col">
            <div class="pl-bars">
              <i class="inc" style="height:${Math.round(m.inc / maxM * 100)}%" title="إيراد: ${num(m.inc / 1000)}"></i>
              <i class="exp" style="height:${Math.round(m.exp / maxM * 100)}%" title="مصروف: ${num(m.exp / 1000)}"></i>
            </div>
            <small>${m.label}</small>
          </div>`).join('')}
        </div>
        <div class="legend"><span class="l-inc">الإيرادات</span><span class="l-exp">المصروفات</span></div>
      </article>
      <article class="panel pad">
        ${lineTitle('توزيع حالات العضويات')}
        <div class="stack-list">${statusCounts.map(s => `
          <div class="methodSum"><span><span class="tag ${s.k}">${s.label}</span></span><b>${s.c}</b><div><i style="width:${ws.members.length ? 100 * s.c / ws.members.length : 0}%"></i></div></div>`).join('')}
        </div>
      </article>
    </div>
    <div class="duo">
      <article class="panel">${lineTitle('أكثر المشتركين حضورًا')}${topMembers.length ? topMembers.map(({ m, c }) => `<div class="item">${person(m, e(m.planName || '—'))}<b>${c} زيارة</b></div>`).join('') : empty('لا توجد بيانات حضور كافية بعد')}</article>
      <article class="panel pad">${lineTitle('تفصيل المصروفات حسب الفئة')}${byExpCat.length ? byExpCat.map(x => `<div class="methodSum"><span>${e(x.cat)}</span><b>${money(x.sum, cur)}</b><div><i style="width:${totalExp ? 100 * x.sum / totalExp : 0}%"></i></div></div>`).join('') : empty('لا توجد مصروفات مسجّلة بعد')}</article>
    </div>`;
}

export function renderSettingsPage(ctx) {
  const { ws, user, today } = ctx;
  const p = ws.profile;
  const shareUrl = `${window.location.origin}/?club=${encodeURIComponent(user.uid)}`;
  return pageTitle('الإعدادات والموقع العام والحساب', 'members', `<span class="date">${icon('CalendarDays', 16)}${dayName(today)}، ${dstr(today)}</span>`) +
    `<div class="prefs">
      <article class="panel">
        ${lineTitle('هوية النادي والموقع العام')}
        <form data-form="clubProfile">
          <div class="pair">
            <label class="field">اسم النادي<input name="clubName" value="${e(p.clubName)}" maxlength="80" required></label>
            <label class="field">اسم المدير<input name="managerName" value="${e(p.managerName)}" maxlength="80" required></label>
          </div>
          <div class="pair">
            <label class="field">العملة<select name="currency">${currencies.map(c => `<option value="${c}" ${c === p.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
            <label class="field">هاتف النادي<input name="phone" value="${e(p.phone)}" maxlength="30" dir="ltr"></label>
          </div>
          <div class="pair">
            <label class="field">رقم واتساب (للحجوزات والتذكير)<input name="whatsapp" value="${e(p.whatsapp)}" maxlength="30" dir="ltr" placeholder="07XXXXXXXX"></label>
            <label class="field">البريد الإلكتروني<input name="email" type="email" value="${e(p.email)}" maxlength="120" dir="ltr"></label>
          </div>
          <label class="field">العنوان<input name="address" value="${e(p.address)}" maxlength="200" placeholder="المدينة، الشارع، رقم المبنى"></label>
          <label class="field">أوقات العمل<input name="hours" value="${e(p.hours)}" maxlength="160"></label>
          <label class="field">نبذة / شعار تسويقي للموقع العام<input name="tagline" value="${e(p.tagline)}" maxlength="220"></label>
          <label class="field">شريط إعلان علوي في الموقع (اختياري)<input name="announcement" value="${e(p.announcement)}" maxlength="300"></label>
          <div class="pair">
            <label class="field">إنستغرام<input name="instagram" value="${e(p.instagram)}" maxlength="120" dir="ltr"></label>
            <label class="field">فيسبوك<input name="facebook" value="${e(p.facebook)}" maxlength="120" dir="ltr"></label>
          </div>
          <label class="check-row"><input type="checkbox" name="publicSiteEnabled" ${p.publicSiteEnabled ? 'checked' : ''}><span>تفعيل الموقع العام للنادي ومشاركته للزوار</span></label>
          <button type="submit" class="primary">${icon('Check', 18)}حفظ الإعدادات ومزامنة الموقع العام</button>
        </form>
      </article>

      <div class="settings-side">
        <article class="panel pad">
          ${lineTitle('حساب Google والمزامنة السحابية')}
          <div class="account-box">
            ${portrait(user.displayName || p.managerName, user.uid, user.photoURL || '')}
            <div><strong>${e(user.displayName || 'مستخدم Google')}</strong><small dir="ltr">${e(user.email || '')}</small></div>
            <span class="tag active">متصل</span>
          </div>
          <p>تُحفظ جميع سجلات ناديك بشكل فوري ومشفر الصلاحيات في Firestore السحابية المرتبطة بحسابك.</p>
          <div class="actions">
            ${btn('syncCloud', 'تحديث من السحابة', 'RefreshCw', 'outline')}
            ${btn('signOut', 'تسجيل الخروج', 'LogOut', 'outline')}
          </div>
        </article>

        <article class="panel pad">
          ${lineTitle('رابط الموقع العام')}
          <p>شارك هذا الرابط مع عملائك لعرض الباقات وجدول الحصص والمدربين وحاسبة السعرات:</p>
          <div class="share-box"><bdi>${e(shareUrl)}</bdi></div>
          <div class="actions">
            ${btn('previewSite', 'معاينة الموقع العام', 'Globe', 'primary')}
            ${btn('copyShare', 'نسخ الرابط', 'Copy', 'outline')}
          </div>
        </article>

        <article class="panel pad">
          ${lineTitle('النسخ الاحتياطي والاستعادة')}
          <p>نزّل نسخة JSON كاملة من جميع وحدات المنصة أو استعدها في أي وقت.</p>
          <div class="actions">
            ${btn('backup', 'تنزيل نسخة احتياطية JSON', 'Download', 'outline')}
            ${btn('restore', 'استعادة نسخة', 'Upload', 'outline')}
          </div>
        </article>

        <article class="panel pad danger-zone">
          ${lineTitle('تصفير المنصة بالكامل')}
          <p>يحذف جميع المشتركين، الحضور، الفواتير، المصروفات، الباقات، الحصص، المدربين، المنتجات، الخزائن، البرامج، والإعلانات لبدء المنصة من الصفر (0).</p>
          ${btn('resetAllConfirm', 'تصفير المنصة الآن', 'AlertTriangle', 'danger')}
        </article>
      </div>
    </div>`;
}

export function renderRegistrationsPage(ctx) {
  const { user, regs = [], platformUsers = [], isAdmin = false, regTab = 'requests', filter = 'all', term = '' } = ctx;
  const activeTab = (regTab === 'accounts' && isAdmin) ? 'accounts' : 'requests';
  const newRegs = regs.filter(r => r.status === 'new').length;
  const approvedRegs = regs.filter(r => r.status === 'approved').length;
  const activeUsers = platformUsers.filter(u => u.status !== 'suspended').length;
  const suspendedUsers = platformUsers.filter(u => u.status === 'suspended').length;
  const q = term.trim().toLowerCase();

  const fmtTs = ts => {
    if (!ts?.seconds) return 'الآن';
    return new Date(ts.seconds * 1000).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  let body = '';
  if (activeTab === 'accounts' && isAdmin) {
    const fUsers = platformUsers.filter(u =>
      (filter === 'all' || (u.status || 'active') === filter) &&
      (!q || (u.displayName + ' ' + u.email + ' ' + (u.clubName || '')).toLowerCase().includes(q))
    );
    const uTabs = { all: `الكل <span>${platformUsers.length}</span>`, active: `نشط <span>${activeUsers}</span>`, suspended: `موقوف <span>${suspendedUsers}</span>` };
    body = `
      <div class="barTools">${queryInput(term, 'ابحث بالاسم أو البريد أو اسم النادي')}${tabs(uTabs, filter)}</div>
      ${fUsers.length ? fUsers.map(u => {
        const isSelf = u.uid === user.uid;
        const st = u.status === 'suspended' ? 'suspended' : 'active';
        return `<div class="item reg-row">
          <div class="person">${portrait(u.displayName || u.email, u.uid, u.photoURL || '')}
            <span><strong>${e(u.displayName || 'مستخدم')} ${u.role === 'admin' ? '<small class="admin-pill">إدارة</small>' : ''}</strong>
              <small><bdi>${e(u.email)}</bdi> · ${e(u.clubName || 'نادي')} · ${num(u.memberCount || 0)} مشترك</small>
              ${u.notes ? `<small class="note-inline">${e(u.notes)}</small>` : ''}
            </span>
          </div>
          <span class="days">${icon('Clock3', 14)}آخر دخول: ${fmtTs(u.lastSeenAt)}</span>
          <span class="tag ${st === 'active' ? 'active' : 'expired'}">${userAccountStatuses[st]}</span>
          <div class="actions">
            <a class="square" title="فتح الموقع العام للنادي" aria-label="فتح الموقع العام" target="_blank" rel="noopener noreferrer" href="/?club=${encodeURIComponent(u.uid)}">${icon('ExternalLink', 17)}</a>
            ${ib('editPlatformUser', 'إدارة وملاحظة', 'Pencil', u.uid)}
            ${!isSelf ? btn('toggleUserStatus', st === 'active' ? 'إيقاف' : 'تفعيل', st === 'active' ? 'Ban' : 'UserCheck', 'outline', u.uid) : ''}
            ${!isSelf ? ib('deletePlatformUser', 'حذف من السجل', 'Trash2', u.uid) : ''}
          </div>
        </div>`;
      }).join('') : empty('لا توجد حسابات مسجلة مطابقة', 'كل من يسجّل الدخول بحساب Google سيظهر هنا تلقائيًا لإدارته.')}`;
  } else {
    const counts = { all: regs.length };
    for (const k of Object.keys(registrationStatuses)) counts[k] = regs.filter(r => r.status === k).length;
    const fRegs = regs.filter(r =>
      (filter === 'all' || r.status === filter) &&
      (!q || (r.name + ' ' + r.phone + ' ' + (r.planName || '') + ' ' + (r.email || '')).toLowerCase().includes(q))
    );
    const rTabs = { all: `الكل <span>${counts.all}</span>`, ...Object.fromEntries(Object.entries(registrationStatuses).map(([k, v]) => [k, `${v} <span>${counts[k]}</span>`])) };
    body = `
      <div class="barTools">${queryInput(term, 'ابحث بالاسم أو الهاتف أو الباقة')}${tabs(rTabs, filter)}</div>
      ${fRegs.length ? fRegs.map(r => `
        <div class="item reg-row">
          <div class="person">${portrait(r.name, r.id)}
            <span><strong>${e(r.name)}</strong>
              <small><bdi>${e(r.phone)}</bdi>${r.planName ? ' · ' + e(r.planName) : ''}${r.goal ? ' · ' + e(r.goal) : ''}</small>
              ${r.note ? `<small class="note-inline">${e(r.note)}</small>` : ''}
            </span>
          </div>
          <span class="days">${icon('CalendarDays', 14)}${fmtTs(r.createdAt)}</span>
          <span class="tag reg-${e(r.status)}">${registrationStatuses[r.status] || r.status}</span>
          <div class="actions">
            ${r.status !== 'approved' ? btn('convertReg', 'تحويل لمشترك', 'UserPlus', 'outline', r.id) : ''}
            ${ib('waReg', 'واتساب', 'MessageCircle', r.id)}
            ${ib('editReg', 'تحديث الحالة', 'Pencil', r.id)}
            ${ib('deleteReg', 'حذف', 'Trash2', r.id)}
          </div>
        </div>`).join('') : empty('لا توجد طلبات تسجيل من الموقع بعد', 'شارك رابط موقعك العام لاستقبال طلبات الاشتراك والحصص التجريبية مباشرة هنا.', btn('copyShare', 'نسخ رابط الموقع العام', 'Copy', 'outline'))}`;
  }

  const mainTabs = isAdmin
    ? `<div class="bar-plain">${tabs({ requests: `طلبات تسجيل الموقع <span>${regs.length}</span>`, accounts: `حسابات Google المسجلة <span>${platformUsers.length}</span>` }, activeTab, 'regTab')}</div>`
    : '';

  return pageTitle('إدارة المسجلين وطلبات الاشتراك', 'members', btn('syncRegistrations', 'تحديث السجل', 'RefreshCw', 'outline') + btn('copyShare', 'نسخ رابط التسجيل', 'Copy', 'primary'), 'أدر كل من سجّل عبر الموقع العام أو بحساب Google من مكان واحد.') +
    mainTabs +
    `<div class="fin-grid">
      <div class="panel summary"><span>طلبات تسجيل جديدة</span><b>${num(newRegs)}</b></div>
      <div class="panel summary net"><span>تم قبولهم كمشتركين</span><b>${num(approvedRegs)}</b></div>
      <div class="panel summary"><span>إجمالي طلبات الموقع</span><b>${num(regs.length)}</b></div>
      <div class="panel summary ${isAdmin && suspendedUsers ? 'exp' : ''}"><span>${isAdmin ? 'حسابات Google المسجلة' : 'إجمالي المشتركين'}</span><b>${num(isAdmin ? platformUsers.length : ctx.live.length)}</b></div>
    </div>
    <article class="panel listings">${body}</article>`;
}

