import {
  initFirebase,
  signInWithGoogle,
  logOut,
  onAuthStateChanged
} from './firebase-client.js';
import {
  loadWorkspace,
  saveProfile,
  syncPublicClub,
  loadPublicClub,
  createItem,
  updateItem,
  deleteItem,
  resetPlatformToZero,
  restoreWorkspaceFromBackup,
  submitPublicRegistration,
  loadRegistrations,
  updateRegistration,
  deleteRegistration,
  PLATFORM_ADMIN_EMAIL,
  upsertPlatformUser,
  loadPlatformUsers,
  adminUpdatePlatformUser,
  adminDeletePlatformUser
} from './store.js';
import { renderLanding } from './landing.js';
import {
  e, icon, btn, ib, dstr, dayName, num, money, labels, empty, portrait, person, tag,
  NAV_GROUPS, PAGE_META,
  renderHome, renderMembersTable, renderVisitRows, renderRenewRows,
  renderMembersPage, renderAttendancePage, renderRenewalsPage, renderPlansPage,
  renderLeadsPage, renderStaffPage, renderClassesPage, renderProgramsPage,
  renderMeasurementsPage, renderLockersPage, renderPOSPage, renderFinancePage,
  renderCouponsPage, renderAnnouncementsPage, renderReportsPage, renderSettingsPage,
  renderRegistrationsPage
} from './modules.js';

const {
  localDay, nowTime, shift, diff, digits, phoneKey, validPhone, makeId, clip, clampNum, toFils,
  methods, planCategories, expenseCategories, productCategories, staffRoles, classDays, classCategories,
  leadSources, leadStatuses, registrationStatuses, userAccountStatuses,
  goals, lockerZones, lockerStatuses, announcementTypes, starterPlanTemplates,
  status: state, eligible, frozen, calcDiscount, calcBMI, bmiLabel, calcTDEE, formatWaPhone, validateBackup
} = window.Nabd;

const $ = s => document.querySelector(s);
const popup = $('#popup');

let user = null;
let ws = null;
let publicPreviewData = null;
let publicClubId = '';
let inPublicPreview = false;
let authError = '';
let busy = false;
let today = localDay();
let page = 'home';
let filter = 'all';
let term = '';
let cursor = 0;
let range = 7;
let logDay = today;
let period = 'month';
let ledgerTab = 'paid';
let posCategory = 'all';
let cart = {};
let pendingBackup = null;
let regs = [];
let platformUsers = [];
let currentAccount = null;
let regTab = 'requests';
let regState = null;
let lpActiveNav = 'lp-features';
let toastTimer;

const isAdmin = () => Boolean(user && String(user.email || '').toLowerCase() === PLATFORM_ADMIN_EMAIL && user.emailVerified === true);

const cur = () => ws?.profile?.currency || 'د.أ';
const live = () => (ws?.members || []).filter(m => !m.archived);
const getMember = id => (ws?.members || []).find(m => m.id === id);
const upcoming = () => live().filter(m => state(m, today) === 'soon').sort((a, b) => a.end.localeCompare(b.end));
const searchKey = v => digits(v).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/[\sـ#-]/g, '');
const matchMember = (m, q) => !q || [m.memberNo, m.name, m.phone, m.email].some(s => searchKey(String(s || '')).includes(searchKey(q)));
const noteLine = (label, val) => `<div class="line"><span>${label}</span><b>${val}</b></div>`;
const field = (label, name, v = '', type = 'text', attrs = '') => `<label class="field">${label}<input name="${name}" value="${e(v)}" type="${type}" ${attrs}></label>`;
const sel = (label, name, opts, val = '') => `<label class="field">${label}<select name="${name}">${opts.map(([k, n]) => `<option value="${e(k)}" ${String(k) === String(val) ? 'selected' : ''}>${e(n)}</option>`).join('')}</select></label>`;
const formWrap = (type, id, html, submitLabel, cls = 'primary') => `<form data-form="${type}" data-id="${e(id || '')}">${html}<div class="dialogFoot"><button type="submit" class="${cls}">${submitLabel}</button>${btn('close', 'إلغاء', '', 'outline')}</div></form>`;

function beep(ok = true) {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = ok ? 'sine' : 'sawtooth';
    osc.frequency.value = ok ? 880 : 210;
    g.gain.value = 0.08;
    osc.connect(g); g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + (ok ? 0.14 : 0.28));
  } catch {}
}

function toast(text, bad = false) {
  clearTimeout(toastTimer);
  const el = $('#toast');
  el.className = bad ? 'error' : '';
  el.innerHTML = icon(bad ? 'CircleAlert' : 'CircleCheck', 18) + e(text);
  el.hidden = false;
  toastTimer = setTimeout(() => el.hidden = true, 3600);
}

function showError(msg) {
  if (popup.open && $('#error')) {
    $('#error').hidden = false;
    $('#error').textContent = msg;
  } else {
    toast(msg, true);
  }
}

function modal(title, body, cls = '') {
  popup.className = cls;
  popup.innerHTML = `<div class="dialogHead"><h2>${title}</h2>${ib('close', 'إغلاق', 'X')}</div><div class="dialogContent"><p id="error" role="alert" hidden></p>${body}</div>`;
  if (!popup.open) popup.showModal();
  popup.scrollTop = 0;
  const first = popup.querySelector('[autofocus]');
  if (first) first.focus();
}

function friendlyErr(err) {
  return err?.friendlyMessage || err?.message || 'حدث خطأ غير متوقع';
}

async function runBusy(fn, okMsg = '') {
  if (busy) return;
  busy = true;
  try {
    const res = await fn();
    if (okMsg) toast(okMsg);
    return res;
  } catch (err) {
    console.error(err);
    showError(friendlyErr(err));
  } finally {
    busy = false;
  }
}

function buildPublicSummary() {
  return {
    clubName: ws.profile.clubName,
    currency: ws.profile.currency,
    tagline: ws.profile.tagline,
    hours: ws.profile.hours,
    address: ws.profile.address,
    phone: ws.profile.phone,
    whatsapp: ws.profile.whatsapp,
    announcement: ws.profile.announcement,
    plansSummary: ws.plans.filter(p => !p.disabled && p.showPublic).slice(0, 25).map(p => ({ name: p.name, category: p.category, days: p.days, price: p.price, description: p.description })),
    classesSummary: ws.classes.filter(c => c.showPublic).slice(0, 40).map(c => ({ name: c.name, category: c.category, dayOfWeek: c.dayOfWeek, startTime: c.startTime, durationMin: c.durationMin, trainerName: c.trainerName, room: c.room })),
    trainersSummary: ws.staff.filter(s => s.active && s.showPublic).slice(0, 25).map(s => ({ name: s.name, role: s.role, specialty: s.specialty, bio: s.bio })),
    productsSummary: ws.products.filter(x => x.active).slice(0, 30).map(x => ({ name: x.name, category: x.category || 'أخرى', salePrice: x.salePrice || 0, inStock: (x.stock || 0) > 0 }))
  };
}

function renderTDEEResult(targetEl, formEl) {
  const v = Object.fromEntries(new FormData(formEl));
  const res = calcTDEE({ weight: v.weight, height: v.height, age: v.age, gender: v.gender, activity: v.activity, goal: v.goal });
  const label = bmiLabel(res.bmi);
  targetEl.innerHTML = `
    <div class="calc-cards">
      <div class="calc-card main"><span>الاحتياج اليومي للهدف</span><strong>${num(res.target)}</strong><small>سعرة حرارية / يوم</small></div>
      <div class="calc-card"><span>مؤشر BMI</span><strong>${res.bmi}</strong><small>${label}</small></div>
      <div class="calc-card"><span>معدل الأيض BMR</span><strong>${num(res.bmr)}</strong><small>سعرة راحة</small></div>
      <div class="calc-card"><span>السعرات الثابتة TDEE</span><strong>${num(res.tdee)}</strong><small>سعرة تثبيت</small></div>
    </div>
    <div class="macro-grid">
      <div class="macro-box p"><span>بروتين</span><b>${res.protein} جم</b></div>
      <div class="macro-box c"><span>كاربوهيدرات</span><b>${res.carbs} جم</b></div>
      <div class="macro-box f"><span>دهون صحية</span><b>${res.fats} جم</b></div>
    </div>`;
}

function updateLpActiveNav(id) {
  if (!id) return;
  lpActiveNav = id;
  document.querySelectorAll('[data-lp-nav]').forEach(a => {
    a.classList.toggle('active', a.dataset.lpNav === id);
  });
}

function updatePosQuote() {
  const box = $('#posQuote');
  if (!box || !ws) return;
  const items = Object.entries(cart).map(([pid, qty]) => ({ p: ws.products.find(x => x.id === pid), qty })).filter(x => x.p);
  const subtotal = items.reduce((a, x) => a + x.p.salePrice * x.qty, 0);
  const input = $('#posCoupon');
  const code = String(input?.value || '').trim().toUpperCase();
  const coupon = code ? ws.coupons.find(c => c.code === code) : null;
  const discount = coupon ? calcDiscount(subtotal, coupon, today) : 0;
  const total = Math.max(0, subtotal - discount);
  let extra = '';
  if (code && !discount) {
    extra = `<small class="neg">كود الخصم غير صالح أو منتهي الصلاحية</small>`;
  } else if (discount && coupon) {
    extra = noteLine(`الخصم (${e(coupon.code)})`, `<span class="success">-${money(discount, cur())}</span>`);
  }
  box.innerHTML =
    (discount ? noteLine('المجموع الفرعي', money(subtotal, cur())) : '') +
    extra +
    `<div class="line pos-total"><span>الإجمالي</span><strong>${money(total, cur())}</strong></div>`;
}

async function syncAccountQuiet() {
  if (!user || !ws) return;
  try {
    const acc = await upsertPlatformUser(user, ws.profile.clubName, live().length);
    if (acc) currentAccount = acc;
  } catch (err) {
    console.error(err);
  }
}

async function bootstrapWorkspace() {
  $('#boot').hidden = false;
  $('#landing').hidden = true;
  $('#shell').hidden = true;
  try {
    ws = await loadWorkspace(user);
    currentAccount = await upsertPlatformUser(user, ws.profile.clubName, live().length);
    try {
      regs = await loadRegistrations(user.uid);
    } catch (err) {
      console.error('regs load:', err);
      regs = [];
    }
    if (isAdmin()) {
      try {
        platformUsers = await loadPlatformUsers();
      } catch (err) {
        console.error('platformUsers load:', err);
        platformUsers = [];
      }
    } else {
      platformUsers = [];
    }
    await syncPublicClub(user.uid, ws);
    inPublicPreview = false;
    renderApp();
  } catch (err) {
    console.error(err);
    authError = friendlyErr(err);
    showLandingView();
  }
}

function showSuspendedView() {
  $('#boot').hidden = true;
  $('#shell').hidden = true;
  const land = $('#landing');
  land.hidden = false;
  land.innerHTML = `
    <div class="suspended-screen">
      <div class="suspended-card">
        <div class="suspended-ic">${icon('ShieldAlert', 44)}</div>
        <h1>تم إيقاف هذا الحساب مؤقتًا</h1>
        <p>تم تعليق وصول حساب <bdi>${e(user?.email || '')}</bdi> من قِبل إدارة المنصة. للمراجعة أو إعادة التفعيل يرجى التواصل مع مسؤول النظام.</p>
        ${currentAccount?.notes ? `<div class="note-box">${e(currentAccount.notes)}</div>` : ''}
        <button type="button" class="lp-lime-btn lp-btn-lg" data-act="signOut">${icon('LogOut', 18)}<span>تسجيل الخروج</span></button>
      </div>
    </div>`;
}

function showLandingView() {
  $('#boot').hidden = true;
  $('#shell').hidden = true;
  const land = $('#landing');
  land.hidden = false;
  const activeClubId = inPublicPreview && ws ? user.uid : publicClubId;
  land.innerHTML = renderLanding({
    pub: inPublicPreview && ws ? buildPublicSummary() : publicPreviewData,
    clubId: activeClubId,
    isPreview: inPublicPreview,
    user,
    authError,
    regState
  });
  document.title = (inPublicPreview ? ws?.profile?.clubName : (publicPreviewData?.clubName || ws?.profile?.clubName || 'نبض برو')) + ' | إدارة النادي الرياضي';
  updateLpActiveNav(lpActiveNav);
  const f = $('#lpCalcForm');
  if (f) f.onsubmit = evt => { evt.preventDefault(); renderTDEEResult($('#lpCalcOut'), f); };
  const rf = $('#lpRegForm');
  if (rf) rf.onsubmit = async evt => {
    evt.preventDefault();
    const fd = new FormData(rf);
    const v = Object.fromEntries(fd.entries());
    const name = clip(v.name, 80);
    const phone = digits(v.phone);
    if (name.length < 2) {
      regState = { err: 'يرجى إدخال الاسم الكامل (حرفان على الأقل).', planName: v.planName || '' };
      showLandingView();
      $('#lp-register')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!validPhone(phone)) {
      regState = { err: 'يرجى إدخال رقم هاتف / واتساب صحيح.', planName: v.planName || '' };
      showLandingView();
      $('#lp-register')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    const targetClub = rf.dataset.clubId || activeClubId;
    const submitBtn = rf.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      await submitPublicRegistration(targetClub, {
        name, phone, email: v.email || '', planName: v.planName || '',
        goal: v.goal || '', note: v.note || '', source: inPublicPreview ? 'معاينة الموقع' : 'الموقع العام'
      });
      if (user && targetClub === user.uid) {
        try { regs = await loadRegistrations(user.uid); } catch {}
      }
      regState = { ok: true, name };
      showLandingView();
      $('#lp-register')?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      regState = { err: friendlyErr(err) || 'تعذّر إرسال الطلب، حاول مجددًا.', planName: v.planName || '' };
      showLandingView();
      $('#lp-register')?.scrollIntoView({ behavior: 'smooth' });
    }
  };
  land.querySelectorAll('[data-lp-nav]').forEach(a => {
    a.onclick = () => updateLpActiveNav(a.dataset.lpNav);
  });
}

function paged(items, renderer) {
  const size = 12, max = Math.max(0, Math.ceil(items.length / size) - 1);
  cursor = Math.min(max, Math.max(0, cursor));
  return renderer(items.slice(cursor * size, (cursor + 1) * size)) +
    (items.length <= size ? '' : `<div class="pager">${ib('prev', 'السابقة', 'ChevronRight', '', cursor ? '' : 'muted')}<bdi>${cursor + 1} / ${max + 1}</bdi>${ib('next', 'التالية', 'ChevronLeft', '', cursor === max ? 'muted' : '')}</div>`);
}

function financeRows() {
  const inPeriod = d => period === 'all' || (period === 'year' ? d.startsWith(today.slice(0, 4)) : period === 'month' ? d.startsWith(today.slice(0, 7)) : d === today);
  const q = term.trim().toLowerCase();
  if (ledgerTab === 'due') {
    const dues = ws.members.filter(m => (m.balanceDue || 0) > 0 && matchMember(m, q));
    return paged(dues, ms => ms.map(m => `<div class="item">${person(m)}<span>${money(m.balanceDue, cur())}</span>${btn('settle', 'تسديد', '', 'outline', m.id)}</div>`).join('') || empty('لا توجد أرصدة مستحقة'));
  }
  if (ledgerTab === 'expenses') {
    const exps = ws.expenses.filter(x => inPeriod(x.day) && (!q || (x.title + ' ' + x.category + ' ' + (x.vendor || '')).toLowerCase().includes(q)));
    return paged(exps, list => list.map(x => `<div class="item trans"><span><strong>${e(x.title)}</strong><small>${e(x.category)} · ${dstr(x.day)}${x.vendor ? ' · ' + e(x.vendor) : ''}</small></span><span class="method">${e(x.method)}</span><b class="neg">-${money(x.amount, cur())}</b><div class="actions">${ib('expense', 'تعديل', 'Pencil', x.id)}${ib('deleteExpense', 'حذف', 'Trash2', x.id)}</div></div>`).join('') || empty('لا توجد مصروفات في هذه الفترة'));
  }
  const inc = ws.ledger.filter(t => inPeriod(t.day) && (!q || ((t.memberName || '') + ' ' + (t.description || '') + ' ' + (t.type || '')).toLowerCase().includes(q)));
  return paged(inc, list => list.map(t => `<div class="item trans">${t.memberId ? person({ id: t.memberId, name: t.memberName || 'مشترك', memberNo: '' }, dstr(t.day)) : `<span><strong>${e(t.memberName || 'عميل عابر')}</strong><small>${dstr(t.day)}</small></span>`}<span>${e(t.type)}<small>${e(t.planName || t.description || t.category)}</small></span><span class="method">${t.paid ? e(t.method) : 'دون دفعة'}</span><b>${money(t.paid, cur())}</b>${ib('receipt', 'إيصال #' + t.invoiceNo, 'ReceiptText', t.id)}</div>`).join('') || empty('لا توجد عمليات مالية في هذه الفترة'));
}

function listRows() {
  if (page === 'members') return paged(ws.members.filter(m => (filter === 'all' ? !m.archived : state(m, today) === filter) && matchMember(m, term)), ms => renderMembersTable(ms, today, cur(), false));
  if (page === 'attendance') return paged(ws.visits.filter(v => v.day === logDay && (!term || (v.memberName + ' ' + v.memberNo).toLowerCase().includes(term.toLowerCase()))), vs => renderVisitRows(vs, ws, today, true));
  if (page === 'finance') return financeRows();
  if (page === 'renewals') {
    const list = filter === 'expired'
      ? live().filter(m => state(m, today) === 'expired').sort((a, b) => b.end.localeCompare(a.end))
      : filter === 'frozen'
        ? live().filter(m => state(m, today) === 'frozen').sort((a, b) => (a.resume || '').localeCompare(b.resume || ''))
        : upcoming();
    return paged(list.filter(m => matchMember(m, term)), ms => renderRenewRows(ms, today));
  }
  return '';
}

function renderApp() {
  if (!user || !ws) { showLandingView(); return; }
  if (currentAccount?.status === 'suspended') { showSuspendedView(); return; }
  if (inPublicPreview) { showLandingView(); return; }

  $('#boot').hidden = true;
  $('#landing').hidden = true;
  $('#shell').hidden = false;

  const alertsCount = upcoming().length;
  const newRegsCount = regs.filter(r => r.status === 'new').length;
  const navBtn = (key, label, ic) => `<button type="button" data-act="nav" data-id="${key}" class="${page === key ? 'selected' : ''}" ${page === key ? 'aria-current="page"' : ''}>${icon(ic, 18)}<span>${label}</span>${key === 'renewals' && alertsCount ? `<b class="count">${alertsCount}</b>` : key === 'registrations' && newRegsCount ? `<b class="count lime">${newRegsCount}</b>` : ''}</button>`;

  $('#rail').innerHTML = `
    <div class="brandrow">
      <button type="button" class="brand" data-act="nav" data-id="home"><img src="assets/nabd.svg" alt="" width="34" height="34"><span>${e(ws.profile.clubName)}</span></button>
      ${ib('menu', 'إغلاق القائمة', 'X', '', 'mobile')}
    </div>
    <div class="rail-scroll">
      ${NAV_GROUPS.map(g => `<div class="nav-group"><div class="nav-label">${g.label}</div>${g.items.map(([k, l, ic]) => navBtn(k, l, ic)).join('')}</div>`).join('')}
      <div class="nav-group"><div class="nav-label">النظام</div>${navBtn('settings', 'الإعدادات والموقع', 'Settings')}<button type="button" data-act="previewSite">${icon('Globe', 18)}<span>معاينة الموقع العام</span></button></div>
    </div>
    <div class="rail-foot">
      <div class="rail-user">${portrait(user.displayName || ws.profile.managerName, user.uid, user.photoURL || '')}<div><strong>${e(ws.profile.managerName)}</strong><small>سحابة Google متصلة</small></div></div>
      ${ib('signOut', 'تسجيل الخروج', 'LogOut')}
    </div>`;

  $('#dock').innerHTML =
    navBtn('home', 'الرئيسية', 'LayoutDashboard') +
    navBtn('members', 'المشتركون', 'Users') +
    btn('checkin', 'حضور QR', 'ScanLine', 'scan') +
    navBtn('registrations', 'المسجلون', 'UserCheck') +
    btn('menu', 'المزيد', 'Menu');

  $('#top').innerHTML = `
    <div class="heading">${ib('menu', 'فتح القائمة', 'Menu', '', 'mobile')}<button type="button" class="brand" data-act="nav" data-id="home"><img src="assets/nabd.svg" alt="" width="32" height="32"><span>${e(ws.profile.clubName)}</span></button></div>
    <div class="top-search"><button type="button" class="search-pill" data-act="find">${icon('Search', 16)}<span>ابحث عن مشترك بالاسم أو الهاتف أو الرقم...</span><kbd>Ctrl K</kbd></button></div>
    <div class="tools">
      ${ib('previewSite', 'معاينة الموقع العام', 'Globe')}
      ${ib('kiosk', 'محطة حضور QR', 'ScanLine')}
      ${ib('alerts', 'تنبيهات التجديد', 'Bell', '', alertsCount ? 'dot' : '')}
      <button type="button" class="user place" data-act="nav" data-id="settings">
        ${portrait(user.displayName || ws.profile.managerName, user.uid, user.photoURL || '')}
        <span><strong>${e(ws.profile.managerName)}</strong><small>${isAdmin() ? 'إدارة المنصة' : 'مزامنة سحابية'}</small></span>
        ${icon('ChevronDown', 14)}
      </button>
    </div>`;

  const monthPrefix = today.slice(0, 7);
  const monthRevenue = ws.ledger.filter(t => t.day.startsWith(monthPrefix)).reduce((a, t) => a + (t.paid || 0), 0);
  const monthExpenses = ws.expenses.filter(x => x.day.startsWith(monthPrefix)).reduce((a, x) => a + (x.amount || 0), 0);
  const totalDue = ws.members.reduce((a, m) => a + (m.balanceDue || 0), 0);

  const ctx = {
    ws, user, today, range, filter, term, logDay, period, ledgerTab, posCategory, cart,
    cur: cur(), live: live(), upcoming, monthRevenue, monthExpenses,
    netProfit: monthRevenue - monthExpenses, totalDue,
    regs, platformUsers, isAdmin: isAdmin(), regTab, newRegsCount
  };

  let html = '';
  switch (page) {
    case 'home': html = renderHome(ctx); break;
    case 'registrations': html = renderRegistrationsPage(ctx); break;
    case 'leads': html = renderLeadsPage(ctx); break;
    case 'reports': html = renderReportsPage(ctx); break;
    case 'members': html = renderMembersPage(ctx, listRows()); break;
    case 'attendance': html = renderAttendancePage(ctx, listRows()); break;
    case 'renewals': html = renderRenewalsPage(ctx, listRows()); break;
    case 'plans': html = renderPlansPage(ctx); break;
    case 'staff': html = renderStaffPage(ctx); break;
    case 'classes': html = renderClassesPage(ctx); break;
    case 'programs': html = renderProgramsPage(ctx); break;
    case 'measurements': html = renderMeasurementsPage(ctx); break;
    case 'lockers': html = renderLockersPage(ctx); break;
    case 'pos': html = renderPOSPage(ctx); break;
    case 'finance': html = renderFinancePage(ctx, listRows()); break;
    case 'coupons': html = renderCouponsPage(ctx); break;
    case 'announcements': html = renderAnnouncementsPage(ctx); break;
    case 'settings': html = renderSettingsPage(ctx); break;
    default: html = renderHome(ctx);
  }
  $('#page').innerHTML = html;
  document.title = (PAGE_META[page]?.[0] || 'الرئيسية') + ' | ' + ws.profile.clubName;

  const calcForm = $('#appCalcForm');
  if (calcForm) {
    calcForm.onsubmit = evt => { evt.preventDefault(); renderTDEEResult($('#appCalcOut'), calcForm); };
  }
  if (page === 'pos') {
    const posC = $('#posCoupon');
    if (posC) posC.oninput = () => updatePosQuote();
    updatePosQuote();
  }
}

function nav(where, f = 'all') {
  page = where; filter = f; term = ''; cursor = 0; logDay = today; ledgerTab = 'paid';
  if (popup.open) popup.close();
  document.body.classList.remove('open');
  renderApp();
  window.scrollTo(0, 0);
}

// --- Core Modals ---
function openMemberForm(type, m = null, prefill = {}) {
  const edit = type === 'edit', renew = type === 'renew';
  const available = ws.plans.filter(p => !p.disabled);
  if (!edit && !available.length) {
    modal('لا توجد باقات متاحة', `<p>أضف باقة اشتراك أولًا قبل تسجيل المشتركين.</p><div class="dialogFoot">${btn('seedStarterPlans', 'إضافة 4 باقات قياسية فورًا', 'Sparkles', 'primary')}${btn('nav', 'إدارة الباقات', 'WalletCards', 'outline', 'plans')}</div>`);
    return;
  }
  const p = available.find(x => x.id === m?.planId) || available[0];
  const trainersOpts = [['', 'بدون مدرب'], ...ws.staff.filter(s => s.active).map(s => [s.id, s.name])];
  const details = renew ? person(m) :
    field('اسم المشترك', 'name', m?.name || prefill.name || '', 'text', 'minlength="2" maxlength="80" required autofocus') +
    `<div class="pair">${field('رقم الهاتف', 'phone', m?.phone || prefill.phone || '', 'tel', 'dir="ltr" maxlength="30" required placeholder="07XXXXXXXX"')}${field('البريد الإلكتروني (اختياري)', 'email', m?.email || prefill.email || '', 'email', 'dir="ltr" maxlength="120"')}</div>` +
    `<div class="pair">${sel('الجنس', 'gender', [['', 'غير محدد'], ['male', 'ذكر'], ['female', 'أنثى']], m?.gender || '')}${field('تاريخ الميلاد', 'birthDate', m?.birthDate || '', 'date')}</div>` +
    `<div class="pair">${sel('الهدف الرياضي', 'goal', [['', '—'], ...goals.map(g => [g, g])], m?.goal || prefill.goal || '')}${sel('المدرب المسؤول', 'trainerId', trainersOpts, m?.trainerId || '')}</div>` +
    `<div class="pair">${field('جهة اتصال للطوارئ', 'emergencyContact', m?.emergencyContact || '', 'text', 'maxlength="80"')}${field('رقم الخزانة', 'lockerNo', m?.lockerNo || '', 'text', 'maxlength="20"')}</div>` +
    `<label class="field">ملاحظات<input name="note" maxlength="500" value="${e(m?.note || prefill.note || '')}"></label>`;

  const subFields = edit ? '' :
    sel('باقة الاشتراك', 'planId', available.map(x => [x.id, `${x.name} — ${x.days} يوم — ${num(x.price / 1000)} ${cur()}`]), p.id) +
    `<div class="pair">${field(`المبلغ المقبوض (${cur()})`, 'paid', p.price / 1000, 'number', `min="0" step="0.001" required`)}${sel('طريقة الدفع', 'method', methods.map(k => [k, k]))}</div>` +
    field('كود خصم (اختياري)', 'coupon', '', 'text', 'dir="ltr" maxlength="30" placeholder="مثال: WELCOME10"') +
    `<div id="quote" class="info"></div>`;

  const hiddenLead = (prefill.leadId ? `<input type="hidden" name="leadId" value="${e(prefill.leadId)}">` : '') +
    (prefill.regId ? `<input type="hidden" name="regId" value="${e(prefill.regId)}">` : '');
  modal(edit ? 'تعديل بيانات المشترك' : renew ? 'تجديد الاشتراك' : 'إضافة مشترك جديد', formWrap(type, m?.id, hiddenLead + details + subFields, edit ? 'حفظ التعديلات' : renew ? 'تأكيد التجديد' : 'تسجيل المشترك'), 'wide');

  if (!edit) {
    const f = popup.querySelector('form').elements;
    const refresh = (resetPaid) => {
      const plan = ws.plans.find(x => x.id === f.planId.value) || available[0];
      const code = String(f.coupon.value || '').trim().toUpperCase();
      const coupon = ws.coupons.find(c => c.code === code);
      const discount = calcDiscount(plan.price, coupon, today);
      const netPrice = Math.max(0, plan.price - discount);
      if (resetPaid) f.paid.value = netPrice / 1000;
      const paidVal = Math.min(netPrice, toFils(f.paid.value));
      const start = m && m.end >= today ? shift(m.end, 1) : today;
      $('#quote').innerHTML =
        noteLine('بداية الاشتراك', dstr(start)) +
        noteLine('تاريخ الانتهاء', dstr(shift(start, plan.days - 1))) +
        (discount ? noteLine(`الخصم (${e(coupon.code)})`, '-' + money(discount, cur())) : '') +
        noteLine('المتبقي ذمة', money(netPrice - paidVal, cur()));
    };
    f.planId.onchange = () => refresh(true);
    f.coupon.oninput = () => refresh(true);
    f.paid.oninput = () => refresh(false);
    refresh(false);
  }
}

function openProfile(m) {
  if (!m) return;
  const logs = ws.visits.filter(v => v.memberId === m.id);
  const seen = logs.some(v => v.day === today);
  const isFroz = frozen(m, today);
  const txs = ws.ledger.filter(r => r.memberId === m.id);
  const trainer = ws.staff.find(s => s.id === m.trainerId);
  const meas = ws.measurements.filter(x => x.memberId === m.id);

  const info =
    noteLine('رقم العضوية', `<bdi>#${m.memberNo}</bdi>`) +
    noteLine('آخر باقة', e(m.planName || '—')) +
    noteLine('تاريخ الانتهاء', dstr(m.end)) +
    (isFroz ? noteLine('تاريخ العودة التلقائي', dstr(m.resume)) : '') +
    (trainer ? noteLine('المدرب المسؤول', e(trainer.name)) : '') +
    (m.lockerNo ? noteLine('رقم الخزانة', e(m.lockerNo)) : '') +
    (m.goal ? noteLine('الهدف', e(m.goal)) : '') +
    noteLine('الرصيد المستحق', money(m.balanceDue || 0, cur())) +
    noteLine('مرات الحضور', logs.length) +
    (meas.length ? noteLine('آخر قياس وزن', `${meas[0].weight} كجم (BMI ${meas[0].bmi || calcBMI(meas[0].weight, meas[0].height)})`) : '');

  const ops = m.archived ? '' :
    (isFroz ? btn('resume', 'فك التجميد', 'Play', 'primary', m.id) : btn('renew', 'تجديد الاشتراك', 'Repeat2', 'primary', m.id)) +
    (eligible(m, today) && !seen ? btn('logVisit', 'تسجيل حضور', 'ScanLine', 'outline', m.id) : '') +
    (eligible(m, today) ? btn('freeze', 'تجميد', 'Snowflake', 'outline', m.id) : '') +
    ((m.balanceDue || 0) > 0 ? btn('settle', 'تسديد الرصيد', 'Wallet', 'outline', m.id) : '') +
    btn('measurementFor', 'إضافة InBody', 'Scale', 'outline', m.id) +
    btn('reminder', 'واتساب تذكير', 'MessageCircle', 'outline', m.id);

  modal('ملف المشترك', `
    <div class="identity">${portrait(m.name, m.memberNo)}<div><h2>${e(m.name)}</h2><p><bdi>#${m.memberNo}</bdi> · <bdi>${e(m.phone)}</bdi></p></div>${tag(m, today)}</div>
    ${seen ? '<p class="success">تم تسجيل حضور المشترك اليوم ✓</p>' : ''}
    <div class="info">${info}</div>
    ${m.note ? `<p class="note">${e(m.note)}</p>` : ''}
    <div class="ops">${ops}${btn('edit', 'تعديل البيانات', 'Pencil', 'outline', m.id)}${!m.archived ? btn('card', 'بطاقة QR', 'IdCard', 'outline', m.id) : ''}</div>
    <h3>سجل الدفعات والاشتراكات</h3>
    ${txs.length ? txs.slice(0, 8).map(r => `<button type="button" class="record" data-act="receipt" data-id="${e(r.id)}"><span>${e(r.type)} ${e(r.planName || r.description || '')}<small>${dstr(r.day)}</small></span><b>${money(r.paid, cur())}</b>${icon('ReceiptText', 18)}</button>`).join('') : '<p>لا توجد عمليات مالية لهذا المشترك.</p>'}
    <div class="actions">
      ${btn('archive', m.archived ? 'استعادة من الأرشيف' : 'نقل للأرشيف', 'Archive', 'quiet', m.id)}
      ${btn('deleteMember', 'حذف المشترك نهائيًا', 'Trash2', 'quiet danger-txt', m.id)}
    </div>`, 'wide');
}

function openCard(m) {
  const code = new window.NabdQR(1, 0);
  code.addData(String(m.memberNo));
  code.make();
  let squares = '';
  for (let y = 0; y < code.moduleCount; y++) for (let x = 0; x < code.moduleCount; x++) {
    if (code.isDark(y, x)) squares += 'M' + x + ' ' + y + 'h1v1h-1z';
  }
  const qr = `<svg role="img" aria-label="رمز العضوية" viewBox="-4 -4 29 29" shape-rendering="crispEdges"><path fill="white" d="M-4 -4h29v29h-29z"/><path fill="black" d="${squares}"/></svg>`;
  const body = `<div class="pass"><div><img src="assets/nabd.svg" alt=""><span>${e(ws.profile.clubName)}</span><strong>${e(m.name)}</strong><bdi>#${m.memberNo}</bdi></div>${qr}</div>`;
  $('#paper').innerHTML = body;
  modal('بطاقة العضوية QR', body + `<p class="help">امسح الرمز في محطة حضور QR أو أدخل الرقم <b>${m.memberNo}</b> مباشرة.</p><div class="dialogFoot">${btn('print', 'طباعة البطاقة', 'Printer', 'primary')}${btn('profile', 'ملف المشترك', '', 'outline', m.id)}</div>`);
}

function openReceipt(r) {
  if (!r) return;
  const body = `<div class="receipt">
    <div class="brand"><img src="assets/nabd.svg" alt="" width="38"><span>${e(ws.profile.clubName)}</span></div>
    <p>إيصال رقم #${r.invoiceNo}</p><hr>
    ${noteLine('التاريخ', dstr(r.day))}
    ${r.memberName ? noteLine('المشترك / العميل', e(r.memberName)) : ''}
    ${noteLine('العملية', e(r.type) + (r.planName ? ' — ' + e(r.planName) : ''))}
    ${r.description ? noteLine('التفاصيل', e(r.description)) : ''}
    ${r.startDay && r.endDay ? noteLine('مدة الاشتراك', dstr(r.startDay) + ' — ' + dstr(r.endDay)) : ''}
    ${r.discount ? noteLine('الخصم' + (r.couponCode ? ' (' + e(r.couponCode) + ')' : ''), '-' + money(r.discount, cur())) : ''}
    ${noteLine('قيمة الفاتورة', money(r.price, cur()))}
    ${noteLine('طريقة الدفع', r.paid ? e(r.method) : 'دون دفعة')}
    ${noteLine('المبلغ المقبوض', money(r.paid, cur()))}
    ${r.price > r.paid ? noteLine('المتبقي ذمة', money(r.price - r.paid, cur())) : ''}
  </div>`;
  $('#paper').innerHTML = body;
  modal('إيصال العملية', body + `<div class="dialogFoot">${btn('print', 'طباعة الإيصال', 'Printer', 'primary')}${r.memberId ? btn('profile', 'ملف المشترك', '', 'outline', r.memberId) : ''}</div>`);
}

function openFinder(isCheckin, isKiosk = false) {
  const renderList = q => live().filter(m => matchMember(m, q)).slice(0, 30).map(m => {
    const seen = ws.visits.some(v => v.day === today && v.memberId === m.id);
    return `<div class="item">${person(m, `<bdi>#${m.memberNo}</bdi> · <bdi>${e(m.phone)}</bdi>`)}
      ${isCheckin && eligible(m, today) ? (seen ? '<span class="success">حضر اليوم</span>' : btn('logVisit', 'حضور', 'Check', 'primary', m.id)) : tag(m, today)}</div>`;
  }).join('') || empty('لا توجد نتائج مطابقة');

  modal(isKiosk ? 'محطة حضور الاستقبال (QR Kiosk)' : isCheckin ? 'تسجيل حضور' : 'البحث عن مشترك',
    `${isKiosk ? `<div id="kioskResult" class="kiosk-banner">${icon('ScanLine', 26)}<div><strong>جاهز لمسح بطاقة العضوية</strong><small>وجّه قارئ QR نحو البطاقة أو اكتب رقم العضوية واضغط Enter</small></div></div>` : ''}
    <label class="query">${icon('Search')}<input autofocus id="quick" type="search" placeholder="الاسم، الهاتف أو رقم العضوية"></label>
    <div id="results">${renderList('')}</div>`, isKiosk ? 'wide' : '');

  const qInput = $('#quick');
  qInput.oninput = evt => { $('#results').innerHTML = renderList(evt.target.value); };
  qInput.onkeydown = async evt => {
    if (evt.key !== 'Enter') return;
    evt.preventDefault();
    const raw = digits(evt.target.value.trim());
    const exact = live().find(m => String(m.memberNo) === raw || (raw.length >= 5 && phoneKey(m.phone) === phoneKey(raw)));
    if (exact) {
      if (!isCheckin && !isKiosk) return openProfile(exact);
      await handleCheckIn(exact, isKiosk);
      if (isKiosk) { qInput.value = ''; $('#results').innerHTML = renderList(''); qInput.focus(); }
    } else if (isKiosk) {
      beep(false);
      $('#kioskResult').className = 'kiosk-banner err';
      $('#kioskResult').innerHTML = `${icon('CircleAlert', 26)}<div><strong>لم يُعثر على مشترك</strong><small>تحقق من رقم العضوية: ${e(raw)}</small></div>`;
    }
  };
}

async function handleCheckIn(m, stayInKiosk = false) {
  const showKiosk = (ok, title, sub) => {
    beep(ok);
    const el = $('#kioskResult');
    if (el) {
      el.className = 'kiosk-banner ' + (ok ? 'ok' : 'err');
      el.innerHTML = `${icon(ok ? 'CircleCheck' : 'CircleAlert', 28)}<div><strong>${title}</strong><small>${sub}</small></div>`;
    }
  };
  if (!eligible(m, today)) {
    const msg = `اشتراك ${m.name} غير سارٍ (${labels[state(m, today)]})`;
    if (stayInKiosk) showKiosk(false, msg, 'يرجى تجديد أو تفعيل العضوية أولًا');
    else showError(msg);
    return;
  }
  if (ws.visits.some(v => v.memberId === m.id && v.day === today)) {
    const msg = `تم تسجيل حضور ${m.name} اليوم مسبقًا`;
    if (stayInKiosk) showKiosk(false, msg, 'دخول متكرر في نفس اليوم');
    else toast(msg, true);
    return;
  }
  await runBusy(async () => {
    const v = { memberId: m.id, memberNo: m.memberNo, memberName: m.name, day: today, time: nowTime(), note: '' };
    const saved = await createItem(user.uid, 'visits', makeId('v'), v);
    ws.visits.unshift(saved);
    beep(true);
    const left = diff(today, m.end);
    if (stayInKiosk) {
      showKiosk(true, `أهلًا ${m.name}! تم تسجيل الحضور`, `متبقي ${left} يوم${m.balanceDue ? ' · تنبيه ذمة: ' + num(m.balanceDue / 1000) + ' ' + cur() : ''}`);
    } else {
      popup.close();
    }
    renderApp();
  }, stayInKiosk ? '' : 'تم تسجيل حضور ' + m.name);
}

function download(name, content, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = 'nabd-pro-' + name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function exportCSV(name, headers, rows) {
  const safe = v => '"' + String(v ?? '').replace(/^[\s=+@-]/, "'$&").replaceAll('"', '""') + '"';
  download(name + '-' + today + '.csv', '\uFEFF' + [headers, ...rows].map(r => r.map(safe).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
}

// --- Click Event Router ---
document.addEventListener('click', async evt => {
  const b = evt.target.closest('[data-act]');
  if (!b || busy) return;
  const { act: a, id } = b.dataset;

  switch (a) {
    case 'googleSignIn':
      authError = '';
      try {
        b.disabled = true;
        await signInWithGoogle();
      } catch (err) {
        console.error(err);
        const code = err?.code || '';
        authError = code === 'auth/popup-blocked'
          ? 'حظر المتصفح نافذة Google المنبثقة. اسمح بالنوافذ المنبثقة ثم أعد المحاولة.'
          : code === 'auth/popup-closed-by-user'
            ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمامها.'
            : 'تعذّر تسجيل الدخول بحساب Google. تأكد من الاتصال وحاول مجددًا.';
        showLandingView();
      } finally {
        if (b) b.disabled = false;
      }
      return;
    case 'signOut':
      await logOut();
      user = null; ws = null; regs = []; platformUsers = []; currentAccount = null;
      regTab = 'requests'; regState = null; inPublicPreview = false; cart = {};
      showLandingView();
      return;
    case 'previewSite':
      regState = null;
      inPublicPreview = true;
      showLandingView();
      window.scrollTo(0, 0);
      return;
    case 'exitPreview':
      regState = null;
      inPublicPreview = false;
      renderApp();
      window.scrollTo(0, 0);
      return;
    case 'enterApp':
      inPublicPreview = false;
      if (user && !ws) {
        publicClubId = '';
        publicPreviewData = null;
        window.history.replaceState({}, '', window.location.pathname);
        await bootstrapWorkspace();
      } else {
        renderApp();
      }
      window.scrollTo(0, 0);
      return;
    case 'pickPublicPlan': {
      const planInput = $('#lpRegPlan');
      if (planInput) planInput.value = id || '';
      regState = regState?.err ? { err: regState.err, planName: id || '' } : null;
      updateLpActiveNav('lp-register');
      $('#lp-register')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    case 'resetRegForm':
      regState = null;
      showLandingView();
      $('#lp-register')?.scrollIntoView({ behavior: 'smooth' });
      return;
    case 'regTab':
      regTab = id; filter = 'all'; term = ''; cursor = 0; renderApp();
      return;
    case 'syncRegistrations':
      await runBusy(async () => {
        regs = await loadRegistrations(user.uid);
        if (isAdmin()) platformUsers = await loadPlatformUsers();
        await syncAccountQuiet();
        renderApp();
      }, 'تم تحديث سجل المسجلين');
      return;
    case 'convertReg': {
      const r = regs.find(x => x.id === id); if (!r) break;
      openMemberForm('new', null, { name: r.name, phone: r.phone, email: r.email || '', goal: r.goal || '', note: r.note || '', regId: r.id });
      break;
    }
    case 'waReg': {
      const r = regs.find(x => x.id === id); if (!r) break;
      const wa = formatWaPhone(r.phone);
      const txt = `مرحبًا ${r.name}، معك ${ws.profile.clubName} بخصوص طلب تسجيلك${r.planName ? ' (' + r.planName + ')' : ''}. يسعدنا مساعدتك لإتمام الاشتراك!`;
      modal('مراسلة مسجّل عبر واتساب', `<textarea id="message" rows="4">${e(txt)}</textarea><div class="dialogFoot">${btn('copyMsg', 'نسخ الرسالة', 'Copy', 'outline')}<a id="wa" class="primary" target="_blank" rel="noopener noreferrer" href="https://wa.me/${wa}?text=${encodeURIComponent(txt)}">${icon('MessageCircle', 18)}فتح محادثة واتساب</a></div>`);
      $('#message').oninput = () => $('#wa').href = `https://wa.me/${wa}?text=${encodeURIComponent($('#message').value)}`;
      break;
    }
    case 'editReg': {
      const r = regs.find(x => x.id === id); if (!r) break;
      modal('إدارة طلب التسجيل', formWrap('editReg', r.id,
        `<p><strong>${e(r.name)}</strong> · <bdi>${e(r.phone)}</bdi></p>` +
        sel('الحالة', 'status', Object.entries(registrationStatuses), r.status || 'new') +
        field('الباقة / الطلب', 'planName', r.planName || '', 'text', 'maxlength="80"') +
        sel('الهدف الرياضي', 'goal', [['', '—'], ...goals.map(g => [g, g])], r.goal || '') +
        `<label class="field">ملاحظات المتابعة<textarea name="note" rows="3" maxlength="400">${e(r.note || '')}</textarea></label>`, 'حفظ التحديث'));
      break;
    }
    case 'deleteReg':
      await runBusy(async () => {
        await deleteRegistration(user.uid, id);
        regs = regs.filter(x => x.id !== id);
        renderApp();
      }, 'تم حذف طلب التسجيل');
      break;
    case 'editPlatformUser': {
      if (!isAdmin()) break;
      const u = platformUsers.find(x => x.uid === id); if (!u) break;
      const isSelf = u.uid === user.uid;
      modal('إدارة حساب Google مسجّل', formWrap('editPlatformUser', u.uid,
        `<div class="account-box">${portrait(u.displayName || u.email, u.uid, u.photoURL || '')}<div><strong>${e(u.displayName || 'مستخدم')}</strong><small dir="ltr">${e(u.email)}</small></div></div>` +
        `<div class="info">${noteLine('النادي', e(u.clubName || '—'))}${noteLine('عدد المشتركين', num(u.memberCount || 0))}</div>` +
        (isSelf ? `<input type="hidden" name="status" value="active">` : sel('حالة الحساب', 'status', Object.entries(userAccountStatuses), u.status || 'active')) +
        `<label class="field">ملاحظات الإدارة<textarea name="notes" rows="3" maxlength="400">${e(u.notes || '')}</textarea></label>`, 'حفظ التعديلات'));
      break;
    }
    case 'toggleUserStatus': {
      if (!isAdmin()) break;
      const u = platformUsers.find(x => x.uid === id); if (!u || u.uid === user.uid) break;
      const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
      await runBusy(async () => {
        const updated = await adminUpdatePlatformUser(u.uid, u, { status: nextStatus });
        platformUsers = platformUsers.map(x => x.uid === u.uid ? updated : x);
        renderApp();
      }, nextStatus === 'suspended' ? 'تم إيقاف الحساب' : 'تم إعادة تفعيل الحساب');
      break;
    }
    case 'deletePlatformUser': {
      if (!isAdmin()) break;
      const u = platformUsers.find(x => x.uid === id); if (!u || u.uid === user.uid) break;
      modal('حذف حساب من السجل', formWrap('deletePlatformUser', u.uid, `<p>هل تريد حذف سجل <b>${e(u.displayName || u.email)}</b> من دليل المسجلين؟</p>`, 'حذف من السجل', 'danger'));
      break;
    }
    case 'menu': document.body.classList.toggle('open'); break;
    case 'nav': nav(id); break;
    case 'close': popup.close(); break;
    case 'find': openFinder(false, false); break;
    case 'checkin': openFinder(true, false); break;
    case 'kiosk': openFinder(true, true); break;
    case 'alerts': nav('renewals'); break;
    case 'filter': filter = id; cursor = 0; renderApp(); break;
    case 'ledger': ledgerTab = id; cursor = 0; renderApp(); break;
    case 'period': period = id; cursor = 0; renderApp(); break;
    case 'posCat': posCategory = id; renderApp(); break;
    case 'logs': page = 'attendance'; logDay = id; cursor = 0; renderApp(); break;
    case 'prev': case 'next': cursor += a === 'prev' ? -1 : 1; $('#rows').innerHTML = listRows(); window.scrollTo(0, 0); break;
    case 'print': case 'printReport': window.print(); break;

    case 'new': openMemberForm('new'); break;
    case 'edit': openMemberForm('edit', getMember(id)); break;
    case 'renew': openMemberForm('renew', getMember(id)); break;
    case 'profile': openProfile(getMember(id)); break;
    case 'card': openCard(getMember(id)); break;
    case 'logVisit': await handleCheckIn(getMember(id), Boolean($('#kioskResult'))); break;

    case 'undo': {
      const v = ws.visits.find(x => x.id === id);
      if (!v) break;
      modal('إلغاء الحضور', formWrap('undo', id, `<p>إلغاء تسجيل حضور <b>${e(v.memberName)}</b>؟</p>`, 'إلغاء الحضور', 'danger'));
      break;
    }
    case 'freeze': modal('تجميد الاشتراك', formWrap('freeze', id, field('عدد أيام التجميد', 'days', 7, 'number', 'min="1" max="365" required') + '<p>تُضاف أيام التجميد تلقائيًا لنهاية الاشتراك وتعود العضوية تلقائيًا بعد انتهاء المدة.</p>', 'تأكيد التجميد')); break;
    case 'resume': modal('فك التجميد', formWrap('resume', id, '<p>ستُستأنف العضوية اليوم وتُحتسب أيام التجميد الفعلية فقط.</p>', 'تفعيل العضوية')); break;
    case 'settle': {
      const m = getMember(id);
      if (!m) break;
      modal('تسديد رصيد ' + e(m.name), formWrap('settle', id, field(`قيمة الدفعة (${cur()})`, 'paid', (m.balanceDue || 0) / 1000, 'number', `min="0.001" max="${(m.balanceDue || 0) / 1000}" step="0.001" required`) + sel('طريقة الدفع', 'method', methods.map(k => [k, k])), 'تسجيل الدفعة'));
      break;
    }
    case 'archive': {
      const m = getMember(id);
      if (!m) break;
      if (!m.archived && (m.balanceDue || 0) > 0) { showError('سدّد الرصيد المستحق قبل نقل المشترك للأرشيف.'); break; }
      modal('أرشيف المشتركين', formWrap('archive', id, `<p>${m.archived ? 'استعادة المشترك للسجل النشط؟' : 'نقل المشترك للأرشيف مع الاحتفاظ بسجله؟'}</p>`, 'تأكيد'));
      break;
    }
    case 'deleteMember': {
      const m = getMember(id);
      if (!m) break;
      modal('حذف مشترك نهائيًا', formWrap('deleteMember', id, `<p>سيتم حذف ملف <b>${e(m.name)}</b> نهائيًا. هل أنت متأكد؟</p>`, 'حذف نهائي', 'danger'));
      break;
    }
    case 'receipt': openReceipt(ws.ledger.find(r => r.id === id)); break;
    case 'reminder': {
      const m = getMember(id); if (!m) break;
      const text = `مرحبًا ${m.name}، اشتراكك في ${ws.profile.clubName} ${m.end < today ? 'انتهى' : 'ينتهي'} بتاريخ ${dstr(m.end)}. يسعدنا تجديد اشتراكك معنا!`;
      const wa = formatWaPhone(m.phone);
      modal('تذكير واتساب', `<textarea id="message" rows="4">${e(text)}</textarea><div class="dialogFoot">${btn('copyMsg', 'نسخ الرسالة', 'Copy', 'outline')}<a id="wa" target="_blank" rel="noopener noreferrer" class="primary" href="https://wa.me/${wa}?text=${encodeURIComponent(text)}">${icon('MessageCircle', 18)}فتح واتساب</a></div>`);
      $('#message').oninput = () => $('#wa').href = `https://wa.me/${wa}?text=${encodeURIComponent($('#message').value)}`;
      break;
    }
    case 'copyMsg':
      try { await navigator.clipboard.writeText($('#message').value); toast('تم نسخ الرسالة'); } catch { toast('انسخ النص يدويًا', true); }
      break;
    case 'copyShare': {
      const url = `${window.location.origin}/?club=${encodeURIComponent(user.uid)}`;
      try { await navigator.clipboard.writeText(url); toast('تم نسخ رابط الموقع العام'); } catch { toast(url); }
      break;
    }

    // Plans
    case 'plan': {
      const p = ws.plans.find(x => x.id === id);
      modal(p ? 'تعديل باقة' : 'إضافة باقة جديدة', formWrap('plan', id,
        field('اسم الباقة', 'name', p?.name || '', 'text', 'maxlength="60" required autofocus') +
        `<div class="pair">${sel('التصنيف', 'category', planCategories.map(c => [c, c]), p?.category || 'صالة رياضية')}${field('المدة (أيام)', 'days', p?.days || 30, 'number', 'min="1" max="3650" required')}</div>` +
        `<div class="pair">${field(`السعر (${cur()})`, 'price', (p?.price || 0) / 1000, 'number', 'min="0" step="0.001" required')}${field('حد أيام التجميد', 'maxFreezeDays', p?.maxFreezeDays || 0, 'number', 'min="0" max="365"')}</div>` +
        field('عدد الزيارات (0 = مفتوح)', 'visitsLimit', p?.visitsLimit || 0, 'number', 'min="0" max="10000"') +
        `<label class="field">وصف الباقة<textarea name="description" rows="2" maxlength="300">${e(p?.description || '')}</textarea></label>` +
        `<label class="check-row"><input type="checkbox" name="showPublic" ${p ? (p.showPublic ? 'checked' : '') : 'checked'}><span>عرض الباقة في الموقع العام</span></label>`, 'حفظ الباقة'));
      break;
    }
    case 'togglePlan': await runBusy(async () => {
      const p = ws.plans.find(x => x.id === id); if (!p) return;
      p.disabled = !p.disabled;
      await updateItem(user.uid, 'plans', p.id, p);
      await syncPublicClub(user.uid, ws);
      renderApp();
    }, 'تم تحديث الباقة'); break;
    case 'deletePlan': await runBusy(async () => {
      await deleteItem(user.uid, 'plans', id);
      ws.plans = ws.plans.filter(x => x.id !== id);
      await syncPublicClub(user.uid, ws);
      renderApp();
    }, 'تم حذف الباقة'); break;
    case 'seedStarterPlans': await runBusy(async () => {
      for (const tpl of starterPlanTemplates) {
        const created = await createItem(user.uid, 'plans', makeId('plan'), tpl);
        ws.plans.push(created);
      }
      await syncPublicClub(user.uid, ws);
      if (popup.open) popup.close();
      renderApp();
    }, 'تمت إضافة 4 باقات قياسية بنجاح'); break;

    // Leads
    case 'lead': {
      const l = ws.leads.find(x => x.id === id);
      modal(l ? 'تعديل عميل محتمل' : 'إضافة عميل محتمل', formWrap('lead', id,
        field('الاسم', 'name', l?.name || '', 'text', 'minlength="2" maxlength="80" required autofocus') +
        `<div class="pair">${field('رقم الهاتف', 'phone', l?.phone || '', 'tel', 'dir="ltr" required')}${sel('المصدر', 'source', leadSources.map(s => [s, s]), l?.source || 'واتساب')}</div>` +
        `<div class="pair">${sel('الحالة', 'status', Object.entries(leadStatuses), l?.status || 'new')}${field('تاريخ المتابعة', 'followUpDay', l?.followUpDay || today, 'date')}</div>` +
        field('الباقة أو الهدف المهتم به', 'interest', l?.interest || '', 'text', 'maxlength="80"') +
        `<label class="field">ملاحظات<textarea name="note" rows="2" maxlength="300">${e(l?.note || '')}</textarea></label>`, 'حفظ العميل'));
      break;
    }
    case 'convertLead': {
      const l = ws.leads.find(x => x.id === id); if (!l) break;
      openMemberForm('new', null, { name: l.name, phone: l.phone, note: l.note, leadId: l.id });
      break;
    }
    case 'waLead': {
      const l = ws.leads.find(x => x.id === id); if (!l) break;
      const wa = formatWaPhone(l.phone);
      modal('مراسلة عميل محتمل', `<p>مرحبًا ${e(l.name)}</p><div class="dialogFoot"><a class="primary" target="_blank" rel="noopener noreferrer" href="https://wa.me/${wa}?text=${encodeURIComponent('مرحبًا ' + l.name + '، معك ' + ws.profile.clubName + ' بخصوص استفسارك عن الاشتراك.')}">${icon('MessageCircle', 18)}فتح محادثة واتساب</a></div>`);
      break;
    }
    case 'deleteLead': await runBusy(async () => { await deleteItem(user.uid, 'leads', id); ws.leads = ws.leads.filter(x => x.id !== id); renderApp(); }, 'تم حذف العميل'); break;

    // Staff
    case 'staff': {
      const s = ws.staff.find(x => x.id === id);
      modal(s ? 'تعديل موظف / مدرب' : 'إضافة مدرب / موظف', formWrap('staff', id,
        field('الاسم الكامل', 'name', s?.name || '', 'text', 'minlength="2" maxlength="80" required autofocus') +
        `<div class="pair">${sel('الدور الوظيفي', 'role', staffRoles.map(r => [r, r]), s?.role || 'مدرب شخصي')}${field('التخصص', 'specialty', s?.specialty || '', 'text', 'maxlength="80"')}</div>` +
        `<div class="pair">${field('الهاتف', 'phone', s?.phone || '', 'tel', 'dir="ltr"')}${field(`الراتب الشهري (${cur()})`, 'salary', (s?.salary || 0) / 1000, 'number', 'min="0" step="0.001"')}</div>` +
        field('نسبة العمولة %', 'commission', s?.commission || 0, 'number', 'min="0" max="100" step="0.5"') +
        `<label class="field">نبذة تعريفية<textarea name="bio" rows="2" maxlength="300">${e(s?.bio || '')}</textarea></label>` +
        `<label class="check-row"><input type="checkbox" name="active" ${s ? (s.active ? 'checked' : '') : 'checked'}><span>نشط حاليًا</span></label>` +
        `<label class="check-row"><input type="checkbox" name="showPublic" ${s ? (s.showPublic ? 'checked' : '') : 'checked'}><span>عرض في الموقع العام</span></label>`, 'حفظ'));
      break;
    }
    case 'deleteStaff': await runBusy(async () => {
      await deleteItem(user.uid, 'staff', id);
      ws.staff = ws.staff.filter(x => x.id !== id);
      await syncPublicClub(user.uid, ws);
      renderApp();
    }, 'تم الحذف'); break;

    // Classes
    case 'gymClass': {
      const c = ws.classes.find(x => x.id === id);
      const tOpts = [['', 'بدون مدرب'], ...ws.staff.filter(s => s.active).map(s => [s.id, s.name])];
      modal(c ? 'تعديل حصة جماعية' : 'إضافة حصة جماعية', formWrap('gymClass', id,
        field('اسم الحصة', 'name', c?.name || '', 'text', 'maxlength="80" required autofocus') +
        `<div class="pair">${sel('الفئة', 'category', classCategories.map(x => [x, x]), c?.category || 'HIIT')}${sel('اليوم', 'dayOfWeek', classDays.map(x => [x, x]), c?.dayOfWeek || 'السبت')}</div>` +
        `<div class="pair">${field('وقت البداية', 'startTime', c?.startTime || '18:00', 'time', 'required')}${field('المدة (دقيقة)', 'durationMin', c?.durationMin || 60, 'number', 'min="10" max="480" required')}</div>` +
        `<div class="pair">${field('القاعة', 'room', c?.room || '', 'text', 'maxlength="50"')}${field('السعة القصوى', 'capacity', c?.capacity || 20, 'number', 'min="1" max="500" required')}</div>` +
        `<div class="pair">${sel('المدرب', 'trainerId', tOpts, c?.trainerId || '')}${field(`رسوم إضافية (${cur()})`, 'price', (c?.price || 0) / 1000, 'number', 'min="0" step="0.001"')}</div>` +
        `<label class="check-row"><input type="checkbox" name="showPublic" ${c ? (c.showPublic ? 'checked' : '') : 'checked'}><span>عرض في جدول الموقع العام</span></label>`, 'حفظ الحصة'));
      break;
    }
    case 'enrollClass': {
      const c = ws.classes.find(x => x.id === id); if (!c) break;
      const enrolled = Array.isArray(c.enrolledIds) ? c.enrolledIds : [];
      modal(`المسجلون في ${e(c.name)}`, `
        <form data-form="classEnrollAdd" data-id="${e(c.id)}" class="inline-form">
          <select name="memberId" required>${live().filter(m => !enrolled.includes(m.id)).map(m => `<option value="${e(m.id)}">${e(m.name)} (#${m.memberNo})</option>`).join('')}</select>
          <button type="submit" class="primary">إضافة</button>
        </form>
        <div class="enroll-list">${enrolled.map(mid => {
          const m = getMember(mid);
          return `<div class="item">${m ? person(m) : `<span>مشترك (${e(mid)})</span>`}${ib('classEnrollRemove', 'إزالة', 'X', c.id + '::' + mid)}</div>`;
        }).join('') || empty('لا يوجد مسجلون في هذه الحصة بعد')}</div>`);
      break;
    }
    case 'classEnrollRemove': {
      const [cid, mid] = id.split('::');
      const c = ws.classes.find(x => x.id === cid); if (!c) break;
      await runBusy(async () => {
        c.enrolledIds = (c.enrolledIds || []).filter(x => x !== mid);
        await updateItem(user.uid, 'classes', c.id, c);
        renderApp();
        popup.close();
      }, 'تمت الإزالة من الحصة');
      break;
    }
    case 'deleteClass': await runBusy(async () => {
      await deleteItem(user.uid, 'classes', id);
      ws.classes = ws.classes.filter(x => x.id !== id);
      await syncPublicClub(user.uid, ws);
      renderApp();
    }, 'تم حذف الحصة'); break;

    // Programs
    case 'program': {
      const p = ws.programs.find(x => x.id === id);
      modal(p ? 'تعديل برنامج' : 'إنشاء برنامج تدريب / تغذية', formWrap('program', id,
        field('عنوان البرنامج', 'title', p?.title || '', 'text', 'maxlength="100" required autofocus') +
        `<div class="pair">${sel('النوع', 'kind', [['workout', 'برنامج تدريبي'], ['nutrition', 'نظام غذائي']], p?.kind || 'workout')}${sel('الهدف', 'goal', goals.map(g => [g, g]), p?.goal || 'لياقة وتحمل')}</div>` +
        field('المستوى (مبتدئ / متوسط / متقدم)', 'level', p?.level || 'متوسط', 'text', 'maxlength="40"') +
        `<div class="pair">${field('السعرات (للتغذية)', 'calories', p?.calories || 0, 'number', 'min="0" max="20000"')}${field('البروتين (جم)', 'protein', p?.protein || 0, 'number', 'min="0" max="1000"')}</div>` +
        `<div class="pair">${field('الكارب (جم)', 'carbs', p?.carbs || 0, 'number', 'min="0" max="2000"')}${field('الدهون (جم)', 'fats', p?.fats || 0, 'number', 'min="0" max="1000"')}</div>` +
        `<label class="field">تفاصيل التمارين أو الوجبات<textarea name="content" rows="7" maxlength="4000" required>${e(p?.content || '')}</textarea></label>`, 'حفظ البرنامج'), 'wide');
      break;
    }
    case 'assignProgram': {
      const p = ws.programs.find(x => x.id === id); if (!p) break;
      const assigned = new Set(p.assignedMemberIds || []);
      modal('إسناد البرنامج للمشتركين', formWrap('assignProgram', id,
        `<div class="check-list">${live().map(m => `<label class="check-row"><input type="checkbox" name="mids" value="${e(m.id)}" ${assigned.has(m.id) ? 'checked' : ''}><span>${e(m.name)} (#${m.memberNo})</span></label>`).join('') || '<p>لا يوجد مشتركون نشطون.</p>'}</div>`, 'حفظ الإسناد'));
      break;
    }
    case 'printProgram': {
      const p = ws.programs.find(x => x.id === id); if (!p) break;
      const body = `<div class="receipt prog-sheet"><div class="brand"><img src="assets/nabd.svg" alt="" width="38"><span>${e(ws.profile.clubName)}</span></div><h2>${e(p.title)}</h2><p>${p.kind === 'nutrition' ? 'نظام غذائي' : 'برنامج تدريبي'} · ${e(p.goal || '')} · ${e(p.level || '')}</p>${p.kind === 'nutrition' && p.calories ? `<hr><div class="line"><span>السعرات: ${p.calories}</span><b>P ${p.protein}g / C ${p.carbs}g / F ${p.fats}g</b></div>` : ''}<hr><pre class="prog-pre">${e(p.content)}</pre></div>`;
      $('#paper').innerHTML = body;
      modal('طباعة البرنامج', body + `<div class="dialogFoot">${btn('print', 'طباعة', 'Printer', 'primary')}</div>`, 'wide');
      break;
    }
    case 'deleteProgram': await runBusy(async () => { await deleteItem(user.uid, 'programs', id); ws.programs = ws.programs.filter(x => x.id !== id); renderApp(); }, 'تم حذف البرنامج'); break;

    // Measurements
    case 'measurement':
    case 'measurementFor': {
      const preMid = a === 'measurementFor' ? id : '';
      if (!live().length) { toast('سجّل مشتركًا أولًا لإضافة قياس InBody', true); break; }
      modal('إضافة قياس جسم (InBody)', formWrap('measurement', '',
        sel('المشترك', 'memberId', live().map(m => [m.id, `${m.name} (#${m.memberNo})`]), preMid) +
        `<div class="pair">${field('التاريخ', 'day', today, 'date', 'required')}${field('الوزن (كجم)', 'weight', 75, 'number', 'min="10" max="400" step="0.1" required')}</div>` +
        `<div class="pair">${field('الطول (سم)', 'height', 175, 'number', 'min="50" max="260" step="0.5"')}${field('نسبة الدهون %', 'bodyFat', 18, 'number', 'min="1" max="80" step="0.1"')}</div>` +
        `<div class="pair">${field('الكتلة العضلية (كجم)', 'muscleMass', 35, 'number', 'min="1" max="200" step="0.1"')}${field('محيط الخصر (سم)', 'waist', 80, 'number', 'min="20" max="250" step="0.5"')}</div>` +
        `<div class="pair">${field('الصدر (سم)', 'chest', 95, 'number', 'min="20" max="250" step="0.5"')}${field('الذراع (سم)', 'arms', 35, 'number', 'min="10" max="100" step="0.5"')}</div>` +
        field('ملاحظة', 'note', '', 'text', 'maxlength="200"'), 'حفظ القياس'));
      break;
    }
    case 'deleteMeasurement': await runBusy(async () => { await deleteItem(user.uid, 'measurements', id); ws.measurements = ws.measurements.filter(x => x.id !== id); renderApp(); }, 'تم حذف القياس'); break;

    // Lockers
    case 'locker': {
      const l = ws.lockers.find(x => x.id === id);
      modal(l ? 'تعديل خزانة' : 'إضافة خزانة', formWrap('locker', id,
        `<div class="pair">${field('رقم الخزانة', 'number', l?.number || '', 'text', 'maxlength="20" required autofocus')}${sel('القسم', 'zone', lockerZones.map(z => [z, z]), l?.zone || 'رجالي')}</div>` +
        `<div class="pair">${sel('الحالة', 'status', Object.entries(lockerStatuses), l?.status || 'available')}${field(`الإيجار الشهري (${cur()})`, 'monthlyFee', (l?.monthlyFee || 0) / 1000, 'number', 'min="0" step="0.001"')}</div>` +
        field('ملاحظة', 'note', l?.note || '', 'text', 'maxlength="200"'), 'حفظ الخزانة'));
      break;
    }
    case 'assignLocker': {
      if (!live().length) { toast('سجّل مشتركًا أولًا', true); break; }
      modal('تخصيص خزانة لمشترك', formWrap('assignLocker', id,
        sel('المشترك', 'memberId', live().map(m => [m.id, `${m.name} (#${m.memberNo})`])) +
        field('تاريخ الانتهاء', 'endDay', shift(today, 30), 'date', 'required') +
        `<label class="check-row"><input type="checkbox" name="charge" checked><span>تسجيل رسم الإيجار الشهري في المقبوضات</span></label>`, 'تأكيد التخصيص'));
      break;
    }
    case 'releaseLocker': await runBusy(async () => {
      const l = ws.lockers.find(x => x.id === id); if (!l) return;
      Object.assign(l, { status: 'available', memberId: '', memberName: '', endDay: '' });
      await updateItem(user.uid, 'lockers', l.id, l);
      renderApp();
    }, 'تم إخلاء الخزانة'); break;
    case 'deleteLocker': await runBusy(async () => { await deleteItem(user.uid, 'lockers', id); ws.lockers = ws.lockers.filter(x => x.id !== id); renderApp(); }, 'تم حذف الخزانة'); break;

    // Products & POS
    case 'product': {
      const p = ws.products.find(x => x.id === id);
      modal(p ? 'تعديل منتج' : 'إضافة منتج للمتجر', formWrap('product', id,
        field('اسم المنتج', 'name', p?.name || '', 'text', 'maxlength="80" required autofocus') +
        `<div class="pair">${sel('الفئة', 'category', productCategories.map(c => [c, c]), p?.category || 'مكملات وبروتين')}${field('رمز SKU', 'sku', p?.sku || '', 'text', 'maxlength="40" dir="ltr"')}</div>` +
        `<div class="pair">${field(`سعر التكلفة (${cur()})`, 'costPrice', (p?.costPrice || 0) / 1000, 'number', 'min="0" step="0.001" required')}${field(`سعر البيع (${cur()})`, 'salePrice', (p?.salePrice || 0) / 1000, 'number', 'min="0" step="0.001" required')}</div>` +
        `<div class="pair">${field('الكمية بالمخزون', 'stock', p?.stock ?? 10, 'number', 'min="0" max="1000000" required')}${field('حد تنبيه النقص', 'minStock', p?.minStock ?? 5, 'number', 'min="0" max="1000000" required')}</div>` +
        `<label class="check-row"><input type="checkbox" name="active" ${p ? (p.active ? 'checked' : '') : 'checked'}><span>متاح للبيع</span></label>`, 'حفظ المنتج'));
      break;
    }
    case 'deleteProduct': await runBusy(async () => { await deleteItem(user.uid, 'products', id); ws.products = ws.products.filter(x => x.id !== id); delete cart[id]; await syncPublicClub(user.uid, ws); renderApp(); }, 'تم حذف المنتج'); break;
    case 'addToCart':
    case 'cartInc': {
      const p = ws.products.find(x => x.id === id); if (!p) break;
      const next = (cart[id] || 0) + 1;
      if (next > p.stock) { toast('الكمية تتجاوز المخزون المتوفر', true); break; }
      cart[id] = next; renderApp(); break;
    }
    case 'cartDec':
      if ((cart[id] || 0) > 1) cart[id]--; else delete cart[id];
      renderApp(); break;
    case 'clearCart': cart = {}; renderApp(); break;

    // Expenses
    case 'expense': {
      const x = ws.expenses.find(r => r.id === id);
      modal(x ? 'تعديل مصروف' : 'تسجيل مصروف تشغيلي', formWrap('expense', id,
        field('عنوان المصروف', 'title', x?.title || '', 'text', 'maxlength="100" required autofocus') +
        `<div class="pair">${sel('الفئة', 'category', expenseCategories.map(c => [c, c]), x?.category || 'أخرى')}${field(`المبلغ (${cur()})`, 'amount', (x?.amount || 0) / 1000, 'number', 'min="0.001" step="0.001" required')}</div>` +
        `<div class="pair">${sel('طريقة الدفع', 'method', methods.map(k => [k, k]), x?.method || 'نقدي')}${field('التاريخ', 'day', x?.day || today, 'date', 'required')}</div>` +
        field('المورد / الجهة', 'vendor', x?.vendor || '', 'text', 'maxlength="80"') +
        field('ملاحظة', 'note', x?.note || '', 'text', 'maxlength="300"'), 'حفظ المصروف'));
      break;
    }
    case 'deleteExpense': await runBusy(async () => { await deleteItem(user.uid, 'expenses', id); ws.expenses = ws.expenses.filter(x => x.id !== id); renderApp(); }, 'تم حذف المصروف'); break;

    // Coupons
    case 'coupon': modal('إنشاء كود خصم', formWrap('coupon', '',
      field('الكود (حروف إنجليزية وأرقام)', 'code', '', 'text', 'maxlength="30" dir="ltr" required autofocus placeholder="RAMADAN20"') +
      `<div class="pair">${sel('نوع الخصم', 'kind', [['percent', 'نسبة مئوية %'], ['fixed', `مبلغ ثابت (${cur()})`]])}${field('القيمة', 'value', 10, 'number', 'min="0.01" step="0.001" required')}</div>` +
      `<div class="pair">${field('الحد الأقصى للاستخدام (0 = غير محدود)', 'maxUses', 0, 'number', 'min="0"')}${field('تاريخ الانتهاء', 'expiryDay', '', 'date')}</div>`, 'إنشاء الكود')); break;
    case 'toggleCoupon': await runBusy(async () => {
      const c = ws.coupons.find(x => x.id === id); if (!c) return;
      c.active = !c.active;
      await updateItem(user.uid, 'coupons', c.id, c);
      renderApp();
    }, 'تم تحديث الكود'); break;
    case 'deleteCoupon': await runBusy(async () => { await deleteItem(user.uid, 'coupons', id); ws.coupons = ws.coupons.filter(x => x.id !== id); renderApp(); }, 'تم حذف الكود'); break;

    // Announcements
    case 'announcement': {
      const an = ws.announcements.find(x => x.id === id);
      modal(an ? 'تعديل إعلان' : 'إضافة إعلان جديد', formWrap('announcement', id,
        field('العنوان', 'title', an?.title || '', 'text', 'maxlength="100" required autofocus') +
        `<div class="pair">${sel('النوع', 'type', Object.entries(announcementTypes), an?.type || 'notice')}${field('التاريخ', 'day', an?.day || today, 'date', 'required')}</div>` +
        `<label class="field">النص<textarea name="body" rows="3" maxlength="600">${e(an?.body || '')}</textarea></label>` +
        `<label class="check-row"><input type="checkbox" name="pinned" ${an?.pinned ? 'checked' : ''}><span>تثبيت أعلى القائمة</span></label>` +
        `<label class="check-row"><input type="checkbox" name="showPublic" ${an?.showPublic ? 'checked' : ''}><span>عرض في شريط الإعلان بالموقع العام</span></label>`, 'حفظ الإعلان'));
      break;
    }
    case 'deleteAnnouncement': await runBusy(async () => { await deleteItem(user.uid, 'announcements', id); ws.announcements = ws.announcements.filter(x => x.id !== id); renderApp(); }, 'تم حذف الإعلان'); break;

    // Exports / Sync / Backup / Zero Reset
    case 'csvMembers':
      exportCSV('members', ['الرقم', 'الاسم', 'الهاتف', 'الباقة', 'الانتهاء', 'الحالة', 'المستحق'],
        ws.members.map(m => [m.memberNo, m.name, m.phone, m.planName, m.end, labels[state(m, today)], (m.balanceDue || 0) / 1000]));
      break;
    case 'csvFinance':
      exportCSV('finance', ['الفاتورة', 'التاريخ', 'النوع', 'المشترك', 'طريقة الدفع', 'المبلغ المقبوض'],
        ws.ledger.map(t => [t.invoiceNo, t.day, t.type, t.memberName, t.method, (t.paid || 0) / 1000]));
      break;
    case 'csvAll':
      exportCSV('members', ['الرقم', 'الاسم', 'الهاتف', 'الباقة', 'الانتهاء', 'الحالة', 'المستحق'],
        ws.members.map(m => [m.memberNo, m.name, m.phone, m.planName, m.end, labels[state(m, today)], (m.balanceDue || 0) / 1000]));
      exportCSV('expenses', ['التاريخ', 'العنوان', 'الفئة', 'المبلغ', 'الطريقة'],
        ws.expenses.map(x => [x.day, x.title, x.category, (x.amount || 0) / 1000, x.method]));
      break;
    case 'syncCloud':
      await runBusy(async () => {
        ws = await loadWorkspace(user);
        try { regs = await loadRegistrations(user.uid); } catch {}
        if (isAdmin()) { try { platformUsers = await loadPlatformUsers(); } catch {} }
        await syncAccountQuiet();
        await syncPublicClub(user.uid, ws);
        renderApp();
      }, 'تم التحديث من السحابة');
      break;
    case 'backup':
      download('backup-' + today + '.json', JSON.stringify(ws, null, 2));
      toast('تم تنزيل النسخة الاحتياطية');
      break;
    case 'restore': $('#restore').click(); break;
    case 'resetAllConfirm':
      modal('تأكيد تصفير المنصة بالكامل', formWrap('resetAll', '',
        `<p>هذا الإجراء سيحذف <strong>جميع</strong> بيانات النادي من السحابة ويعيد كل العدادات إلى الصفر (0). اكتب كلمة <b>تصفير</b> للتأكيد:</p>` +
        field('اكتب: تصفير', 'confirmWord', '', 'text', 'required autofocus autocomplete="off"'), 'تأكيد التصفير النهائي', 'danger'));
      break;
  }
});

// --- Form Submit Router ---
document.addEventListener('submit', async evt => {
  const f = evt.target;
  if (!f.dataset?.form) return;
  evt.preventDefault();
  const type = f.dataset.form, id = f.dataset.id;
  const fd = new FormData(f);
  const v = Object.fromEntries(fd.entries());

  await runBusy(async () => {
    switch (type) {
      case 'new': {
        const phone = digits(v.phone);
        if (!validPhone(phone)) throw Error('تحقق من رقم الهاتف');
        if (ws.members.some(x => phoneKey(x.phone) === phoneKey(phone))) throw Error('رقم الهاتف مسجّل بالفعل');
        const plan = ws.plans.find(p => p.id === v.planId);
        if (!plan) throw Error('اختر باقة صالحة');
        const code = String(v.coupon || '').trim().toUpperCase();
        const coupon = ws.coupons.find(c => c.code === code);
        const discount = calcDiscount(plan.price, coupon, today);
        const netPrice = Math.max(0, plan.price - discount);
        const paid = Math.min(netPrice, toFils(v.paid));
        const endDay = shift(today, plan.days - 1);
        const memberNo = ws.profile.nextMemberNumber || 1001;
        const invoiceNo = ws.profile.nextInvoiceNumber || 1;
        ws.profile.nextMemberNumber = memberNo + 1;
        ws.profile.nextInvoiceNumber = invoiceNo + 1;
        await saveProfile(user.uid, ws.profile);

        const m = await createItem(user.uid, 'members', makeId('m'), {
          memberNo, name: v.name, phone, email: v.email || '', gender: v.gender || '',
          birthDate: v.birthDate || '', emergencyContact: v.emergencyContact || '', goal: v.goal || '',
          planId: plan.id, planName: plan.name, joined: today, end: endDay, resume: '',
          trainerId: v.trainerId || '', lockerNo: v.lockerNo || '', note: v.note || '',
          balanceDue: netPrice - paid, archived: false
        });
        ws.members.unshift(m);

        const tx = await createItem(user.uid, 'ledger', makeId('tx'), {
          invoiceNo, memberId: m.id, memberName: m.name, type: 'اشتراك جديد', category: 'عضويات',
          description: plan.name, planName: plan.name, startDay: today, endDay,
          price: netPrice, discount, couponCode: discount ? coupon.code : '', paid, method: v.method, day: today
        });
        ws.ledger.unshift(tx);

        if (discount && coupon) {
          coupon.usedCount = (coupon.usedCount || 0) + 1;
          await updateItem(user.uid, 'coupons', coupon.id, coupon);
        }
        if (v.leadId) {
          const lead = ws.leads.find(l => l.id === v.leadId);
          if (lead) { lead.status = 'converted'; await updateItem(user.uid, 'leads', lead.id, lead); }
        }
        if (v.regId) {
          const reg = regs.find(r => r.id === v.regId);
          if (reg) {
            const updated = await updateRegistration(user.uid, reg.id, reg, { status: 'approved' });
            regs = regs.map(r => r.id === reg.id ? updated : r);
          }
        }
        syncAccountQuiet();
        popup.close(); renderApp(); toast('تم تسجيل المشترك #' + memberNo); openProfile(m);
        break;
      }

      case 'edit': {
        const m = getMember(id); if (!m) return;
        const phone = digits(v.phone);
        if (!validPhone(phone)) throw Error('تحقق من رقم الهاتف');
        if (ws.members.some(x => x.id !== m.id && phoneKey(x.phone) === phoneKey(phone))) throw Error('رقم الهاتف مستخدم لمشترك آخر');
        Object.assign(m, {
          name: clip(v.name, 80), phone, email: clip(v.email, 120), gender: v.gender || '',
          birthDate: v.birthDate || '', emergencyContact: clip(v.emergencyContact, 80),
          goal: v.goal || '', trainerId: v.trainerId || '', lockerNo: clip(v.lockerNo, 20), note: clip(v.note, 500)
        });
        await updateItem(user.uid, 'members', m.id, m);
        popup.close(); renderApp(); toast('تم حفظ التعديلات'); openProfile(m);
        break;
      }

      case 'renew': {
        const m = getMember(id); if (!m) return;
        const plan = ws.plans.find(p => p.id === v.planId); if (!plan) throw Error('اختر باقة');
        const code = String(v.coupon || '').trim().toUpperCase();
        const coupon = ws.coupons.find(c => c.code === code);
        const discount = calcDiscount(plan.price, coupon, today);
        const netPrice = Math.max(0, plan.price - discount);
        const paid = Math.min(netPrice, toFils(v.paid));
        const start = m.end >= today ? shift(m.end, 1) : today;
        const end = shift(start, plan.days - 1);
        const invoiceNo = ws.profile.nextInvoiceNumber || 1;
        ws.profile.nextInvoiceNumber = invoiceNo + 1;
        await saveProfile(user.uid, ws.profile);

        Object.assign(m, { planId: plan.id, planName: plan.name, end, resume: '', balanceDue: (m.balanceDue || 0) + (netPrice - paid) });
        await updateItem(user.uid, 'members', m.id, m);
        const tx = await createItem(user.uid, 'ledger', makeId('tx'), {
          invoiceNo, memberId: m.id, memberName: m.name, type: 'تجديد اشتراك', category: 'عضويات',
          description: plan.name, planName: plan.name, startDay: start, endDay: end,
          price: netPrice, discount, couponCode: discount ? coupon.code : '', paid, method: v.method, day: today
        });
        ws.ledger.unshift(tx);
        if (discount && coupon) {
          coupon.usedCount = (coupon.usedCount || 0) + 1;
          await updateItem(user.uid, 'coupons', coupon.id, coupon);
        }
        popup.close(); renderApp(); toast('تم تجديد الاشتراك'); openReceipt(tx);
        break;
      }

      case 'settle': {
        const m = getMember(id); if (!m) return;
        const paid = toFils(v.paid);
        if (paid <= 0 || paid > (m.balanceDue || 0)) throw Error('تحقق من قيمة الدفعة');
        const invoiceNo = ws.profile.nextInvoiceNumber || 1;
        ws.profile.nextInvoiceNumber = invoiceNo + 1;
        await saveProfile(user.uid, ws.profile);
        m.balanceDue = (m.balanceDue || 0) - paid;
        await updateItem(user.uid, 'members', m.id, m);
        const tx = await createItem(user.uid, 'ledger', makeId('tx'), {
          invoiceNo, memberId: m.id, memberName: m.name, type: 'تسديد ذمة', category: 'تحصيل ذمم',
          description: 'تسديد رصيد مستحق', planName: m.planName || '', startDay: '', endDay: '',
          price: paid, discount: 0, couponCode: '', paid, method: v.method, day: today
        });
        ws.ledger.unshift(tx);
        popup.close(); renderApp(); toast('تم تسجيل الدفعة'); openReceipt(tx);
        break;
      }

      case 'freeze': {
        const m = getMember(id); if (!m) return;
        const days = clampNum(v.days, 1, 365, true);
        m.resume = shift(today, days);
        m.end = shift(m.end, days);
        await updateItem(user.uid, 'members', m.id, m);
        popup.close(); renderApp(); toast('تم تجميد الاشتراك');
        break;
      }
      case 'resume': {
        const m = getMember(id); if (!m) return;
        const rem = Math.max(0, diff(today, m.resume));
        m.end = shift(m.end, -rem);
        m.resume = '';
        await updateItem(user.uid, 'members', m.id, m);
        popup.close(); renderApp(); toast('تم تفعيل العضوية');
        break;
      }
      case 'archive': {
        const m = getMember(id); if (!m) return;
        m.archived = !m.archived;
        await updateItem(user.uid, 'members', m.id, m);
        popup.close(); renderApp(); toast('تم تحديث الأرشيف');
        break;
      }
      case 'deleteMember': {
        await deleteItem(user.uid, 'members', id);
        ws.members = ws.members.filter(x => x.id !== id);
        popup.close(); renderApp(); toast('تم حذف المشترك');
        break;
      }
      case 'undo': {
        await deleteItem(user.uid, 'visits', id);
        ws.visits = ws.visits.filter(x => x.id !== id);
        popup.close(); renderApp(); toast('تم إلغاء الحضور');
        break;
      }

      case 'plan': {
        const existing = ws.plans.find(x => x.id === id);
        const obj = {
          name: clip(v.name, 60), category: v.category || 'صالة رياضية',
          days: clampNum(v.days, 1, 3650, true), price: toFils(v.price),
          maxFreezeDays: clampNum(v.maxFreezeDays, 0, 365, true),
          visitsLimit: clampNum(v.visitsLimit, 0, 10000, true),
          description: clip(v.description, 300),
          colorIndex: existing ? existing.colorIndex : ws.plans.length % 4,
          disabled: existing ? existing.disabled : false,
          showPublic: Boolean(f.elements.showPublic?.checked)
        };
        if (existing) { Object.assign(existing, obj); await updateItem(user.uid, 'plans', existing.id, existing); }
        else ws.plans.push(await createItem(user.uid, 'plans', makeId('plan'), obj));
        await syncPublicClub(user.uid, ws);
        popup.close(); renderApp(); toast('تم حفظ الباقة');
        break;
      }

      case 'lead': {
        const phone = digits(v.phone);
        if (!validPhone(phone)) throw Error('تحقق من رقم الهاتف (5 أرقام على الأقل)');
        const existing = ws.leads.find(x => x.id === id);
        const obj = {
          name: clip(v.name, 80), phone, source: v.source || 'واتساب',
          status: v.status || 'new', interest: clip(v.interest, 80),
          followUpDay: v.followUpDay || '', note: clip(v.note, 300)
        };
        if (existing) { Object.assign(existing, obj); await updateItem(user.uid, 'leads', existing.id, existing); }
        else ws.leads.unshift(await createItem(user.uid, 'leads', makeId('lead'), obj));
        popup.close(); renderApp(); toast('تم حفظ العميل المحتمل');
        break;
      }

      case 'editReg': {
        const reg = regs.find(x => x.id === id); if (!reg) return;
        const updated = await updateRegistration(user.uid, reg.id, reg, {
          status: v.status, planName: v.planName, goal: v.goal, note: v.note
        });
        regs = regs.map(x => x.id === reg.id ? updated : x);
        popup.close(); renderApp(); toast('تم تحديث طلب التسجيل');
        break;
      }

      case 'editPlatformUser': {
        if (!isAdmin()) throw Error('هذا الإجراء متاح لإدارة المنصة فقط');
        const u = platformUsers.find(x => x.uid === id); if (!u) return;
        const status = u.uid === user.uid ? 'active' : (v.status === 'suspended' ? 'suspended' : 'active');
        const updated = await adminUpdatePlatformUser(u.uid, u, { status, notes: v.notes });
        platformUsers = platformUsers.map(x => x.uid === u.uid ? updated : x);
        popup.close(); renderApp(); toast('تم تحديث سجل الحساب');
        break;
      }

      case 'deletePlatformUser': {
        if (!isAdmin()) throw Error('هذا الإجراء متاح لإدارة المنصة فقط');
        if (id === user.uid) throw Error('لا يمكنك حذف حسابك الإداري');
        await adminDeletePlatformUser(id);
        platformUsers = platformUsers.filter(x => x.uid !== id);
        popup.close(); renderApp(); toast('تم حذف السجل');
        break;
      }

      case 'staff': {
        const existing = ws.staff.find(x => x.id === id);
        const obj = {
          name: clip(v.name, 80), role: v.role, specialty: clip(v.specialty, 80),
          phone: digits(v.phone || ''), salary: toFils(v.salary || 0),
          commission: clampNum(v.commission || 0, 0, 100), bio: clip(v.bio, 300),
          active: Boolean(f.elements.active?.checked), showPublic: Boolean(f.elements.showPublic?.checked)
        };
        if (existing) { Object.assign(existing, obj); await updateItem(user.uid, 'staff', existing.id, existing); }
        else ws.staff.push(await createItem(user.uid, 'staff', makeId('stf'), obj));
        await syncPublicClub(user.uid, ws);
        popup.close(); renderApp(); toast('تم حفظ بيانات الموظف');
        break;
      }

      case 'gymClass': {
        const existing = ws.classes.find(x => x.id === id);
        const tr = ws.staff.find(s => s.id === v.trainerId);
        const obj = {
          name: clip(v.name, 80), category: v.category, dayOfWeek: v.dayOfWeek,
          startTime: v.startTime, durationMin: clampNum(v.durationMin, 10, 480, true),
          room: clip(v.room, 50), trainerId: tr ? tr.id : '', trainerName: tr ? tr.name : '',
          capacity: clampNum(v.capacity, 1, 500, true), enrolledIds: existing?.enrolledIds || [],
          price: toFils(v.price || 0), showPublic: Boolean(f.elements.showPublic?.checked)
        };
        if (existing) { Object.assign(existing, obj); await updateItem(user.uid, 'classes', existing.id, existing); }
        else ws.classes.push(await createItem(user.uid, 'classes', makeId('cls'), obj));
        await syncPublicClub(user.uid, ws);
        popup.close(); renderApp(); toast('تم حفظ الحصة');
        break;
      }

      case 'classEnrollAdd': {
        const c = ws.classes.find(x => x.id === id); if (!c) return;
        if ((c.enrolledIds || []).length >= c.capacity) throw Error('اكتملت سعة الحصة');
        c.enrolledIds = [...new Set([...(c.enrolledIds || []), v.memberId])];
        await updateItem(user.uid, 'classes', c.id, c);
        popup.close(); renderApp(); toast('تم تسجيل المشترك في الحصة');
        break;
      }

      case 'program': {
        const existing = ws.programs.find(x => x.id === id);
        const obj = {
          title: clip(v.title, 100), kind: v.kind === 'nutrition' ? 'nutrition' : 'workout',
          level: clip(v.level, 40), goal: clip(v.goal, 60),
          calories: clampNum(v.calories || 0, 0, 20000, true),
          protein: clampNum(v.protein || 0, 0, 1000, true),
          carbs: clampNum(v.carbs || 0, 0, 2000, true),
          fats: clampNum(v.fats || 0, 0, 1000, true),
          content: clip(v.content, 4000), assignedMemberIds: existing?.assignedMemberIds || []
        };
        if (existing) { Object.assign(existing, obj); await updateItem(user.uid, 'programs', existing.id, existing); }
        else ws.programs.unshift(await createItem(user.uid, 'programs', makeId('prg'), obj));
        popup.close(); renderApp(); toast('تم حفظ البرنامج');
        break;
      }
      case 'assignProgram': {
        const p = ws.programs.find(x => x.id === id); if (!p) return;
        p.assignedMemberIds = fd.getAll('mids').map(String).slice(0, 100);
        await updateItem(user.uid, 'programs', p.id, p);
        popup.close(); renderApp(); toast('تم تحديث إسناد البرنامج');
        break;
      }

      case 'measurement': {
        const m = getMember(v.memberId); if (!m) throw Error('اختر المشترك');
        const w = clampNum(v.weight, 10, 400), h = clampNum(v.height || 170, 50, 260);
        const obj = {
          memberId: m.id, memberName: m.name, day: v.day || today, weight: w, height: h,
          bodyFat: clampNum(v.bodyFat || 1, 1, 80), muscleMass: clampNum(v.muscleMass || 1, 1, 200),
          waist: clampNum(v.waist || 20, 20, 250), chest: clampNum(v.chest || 20, 20, 250),
          arms: clampNum(v.arms || 10, 10, 100), bmi: calcBMI(w, h), note: clip(v.note, 200)
        };
        ws.measurements.unshift(await createItem(user.uid, 'measurements', makeId('ms'), obj));
        popup.close(); renderApp(); toast('تم حفظ قياس InBody');
        break;
      }

      case 'locker': {
        const existing = ws.lockers.find(x => x.id === id);
        const obj = {
          number: clip(v.number, 20), zone: v.zone, status: v.status,
          memberId: v.status === 'occupied' ? (existing?.memberId || '') : '',
          memberName: v.status === 'occupied' ? (existing?.memberName || '') : '',
          monthlyFee: toFils(v.monthlyFee || 0), endDay: existing?.endDay || '', note: clip(v.note, 200)
        };
        if (existing) { Object.assign(existing, obj); await updateItem(user.uid, 'lockers', existing.id, existing); }
        else ws.lockers.push(await createItem(user.uid, 'lockers', makeId('lk'), obj));
        ws.lockers.sort((a, b) => String(a.number).localeCompare(String(b.number), 'en', { numeric: true }));
        popup.close(); renderApp(); toast('تم حفظ الخزانة');
        break;
      }
      case 'assignLocker': {
        const l = ws.lockers.find(x => x.id === id);
        const m = getMember(v.memberId);
        if (!l || !m) throw Error('بيانات غير مكتملة');
        Object.assign(l, { status: 'occupied', memberId: m.id, memberName: m.name, endDay: v.endDay || '' });
        await updateItem(user.uid, 'lockers', l.id, l);
        if (f.elements.charge?.checked && (l.monthlyFee || 0) > 0) {
          const invoiceNo = ws.profile.nextInvoiceNumber || 1;
          ws.profile.nextInvoiceNumber = invoiceNo + 1;
          await saveProfile(user.uid, ws.profile);
          ws.ledger.unshift(await createItem(user.uid, 'ledger', makeId('tx'), {
            invoiceNo, memberId: m.id, memberName: m.name, type: 'إيجار خزانة', category: 'خزائن',
            description: `خزانة #${l.number} (${l.zone})`, planName: '', startDay: today, endDay: l.endDay,
            price: l.monthlyFee, discount: 0, couponCode: '', paid: l.monthlyFee, method: 'نقدي', day: today
          }));
        }
        popup.close(); renderApp(); toast('تم تخصيص الخزانة');
        break;
      }

      case 'product': {
        const existing = ws.products.find(x => x.id === id);
        const obj = {
          name: clip(v.name, 80), category: v.category, sku: clip(v.sku, 40),
          costPrice: toFils(v.costPrice), salePrice: toFils(v.salePrice),
          stock: clampNum(v.stock, 0, 1000000, true), minStock: clampNum(v.minStock, 0, 1000000, true),
          active: Boolean(f.elements.active?.checked)
        };
        if (existing) { Object.assign(existing, obj); await updateItem(user.uid, 'products', existing.id, existing); }
        else ws.products.push(await createItem(user.uid, 'products', makeId('prd'), obj));
        await syncPublicClub(user.uid, ws);
        popup.close(); renderApp(); toast('تم حفظ المنتج');
        break;
      }

      case 'posCheckout': {
        const items = Object.entries(cart).map(([pid, qty]) => ({ p: ws.products.find(x => x.id === pid), qty })).filter(x => x.p);
        if (!items.length) throw Error('السلة فارغة');
        const subtotal = items.reduce((a, x) => a + x.p.salePrice * x.qty, 0);
        const code = String(v.coupon || '').trim().toUpperCase();
        const coupon = ws.coupons.find(c => c.code === code);
        const discount = calcDiscount(subtotal, coupon, today);
        const total = Math.max(0, subtotal - discount);
        const m = v.memberId ? getMember(v.memberId) : null;
        const invoiceNo = ws.profile.nextInvoiceNumber || 1;
        ws.profile.nextInvoiceNumber = invoiceNo + 1;
        await saveProfile(user.uid, ws.profile);

        for (const { p, qty } of items) {
          p.stock = Math.max(0, p.stock - qty);
          await updateItem(user.uid, 'products', p.id, p);
        }
        const tx = await createItem(user.uid, 'ledger', makeId('tx'), {
          invoiceNo, memberId: m ? m.id : '', memberName: m ? m.name : 'عميل عابر',
          type: 'مبيعات متجر POS', category: 'متجر',
          description: items.map(x => `${x.p.name} ×${x.qty}`).join('، ').slice(0, 240),
          planName: '', startDay: '', endDay: '',
          price: total, discount, couponCode: discount ? coupon.code : '', paid: total, method: v.method, day: today
        });
        ws.ledger.unshift(tx);
        if (discount && coupon) {
          coupon.usedCount = (coupon.usedCount || 0) + 1;
          await updateItem(user.uid, 'coupons', coupon.id, coupon);
        }
        await syncPublicClub(user.uid, ws);
        cart = {}; renderApp(); toast('تم إتمام البيع بنجاح'); openReceipt(tx);
        break;
      }

      case 'expense': {
        const existing = ws.expenses.find(x => x.id === id);
        const obj = {
          title: clip(v.title, 100), category: v.category, amount: toFils(v.amount),
          method: v.method, day: v.day || today, vendor: clip(v.vendor, 80), note: clip(v.note, 300)
        };
        if (existing) { Object.assign(existing, obj); await updateItem(user.uid, 'expenses', existing.id, existing); }
        else ws.expenses.unshift(await createItem(user.uid, 'expenses', makeId('exp'), obj));
        popup.close(); renderApp(); toast('تم حفظ المصروف');
        break;
      }

      case 'coupon': {
        const code = String(v.code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30);
        if (code.length < 2) throw Error('أدخل كود خصم صالحًا (حروف إنجليزية أو أرقام)');
        if (ws.coupons.some(c => c.code === code)) throw Error('الكود موجود مسبقًا');
        const val = v.kind === 'percent' ? clampNum(v.value, 1, 100, true) : toFils(v.value);
        ws.coupons.unshift(await createItem(user.uid, 'coupons', makeId('cpn'), {
          code, kind: v.kind, value: val, maxUses: clampNum(v.maxUses || 0, 0, 1000000, true),
          usedCount: 0, expiryDay: v.expiryDay || '', active: true
        }));
        popup.close(); renderApp(); toast('تم إنشاء كود الخصم');
        break;
      }

      case 'announcement': {
        const existing = ws.announcements.find(x => x.id === id);
        const obj = {
          title: clip(v.title, 100), body: clip(v.body, 600), type: v.type,
          day: v.day || today, pinned: Boolean(f.elements.pinned?.checked),
          showPublic: Boolean(f.elements.showPublic?.checked)
        };
        if (existing) { Object.assign(existing, obj); await updateItem(user.uid, 'announcements', existing.id, existing); }
        else ws.announcements.unshift(await createItem(user.uid, 'announcements', makeId('ann'), obj));
        if (obj.showPublic) {
          ws.profile.announcement = obj.title;
          await saveProfile(user.uid, ws.profile);
          await syncPublicClub(user.uid, ws);
        }
        popup.close(); renderApp(); toast('تم حفظ الإعلان');
        break;
      }

      case 'clubProfile': {
        Object.assign(ws.profile, {
          clubName: clip(v.clubName, 80), managerName: clip(v.managerName, 80),
          currency: v.currency, phone: clip(v.phone, 30), whatsapp: clip(v.whatsapp, 30),
          email: clip(v.email, 120), address: clip(v.address, 200), hours: clip(v.hours, 160),
          tagline: clip(v.tagline, 220), announcement: clip(v.announcement, 300),
          instagram: clip(v.instagram, 120), facebook: clip(v.facebook, 120),
          publicSiteEnabled: Boolean(f.elements.publicSiteEnabled?.checked)
        });
        await saveProfile(user.uid, ws.profile);
        await syncPublicClub(user.uid, ws);
        syncAccountQuiet();
        renderApp(); toast('تم حفظ الإعدادات ومزامنة الموقع العام');
        break;
      }

      case 'resetAll': {
        if (String(v.confirmWord || '').trim() !== 'تصفير') throw Error('اكتب كلمة «تصفير» بدقة للتأكيد');
        ws = await resetPlatformToZero(user.uid, ws, user);
        cart = {};
        syncAccountQuiet();
        popup.close(); page = 'home'; renderApp(); toast('تم تصفير المنصة بالكامل والبدء من الصفر (0)');
        break;
      }

      case 'restoreConfirm': {
        if (!pendingBackup) throw Error('لا يوجد ملف جاهز للاستعادة');
        download('before-restore-' + today + '.json', JSON.stringify(ws));
        ws = await restoreWorkspaceFromBackup(user.uid, pendingBackup, ws, user);
        pendingBackup = null;
        popup.close(); page = 'home'; renderApp(); toast('تم استعادة النسخة الاحتياطية بنجاح');
        break;
      }
    }
  });
});

$('#restore').onchange = async evt => {
  const file = evt.target.files[0]; evt.target.value = '';
  if (!file) return;
  try {
    pendingBackup = validateBackup(JSON.parse(await file.text()));
    modal('استعادة نسخة احتياطية', formWrap('restoreConfirm', '',
      `<p>ستُستبدل بيانات النادي الحالية ببيانات <b>${e(pendingBackup.profile.clubName)}</b> (${(pendingBackup.members || []).length} مشترك). سيتم تنزيل نسخة احتياطية من سجلاتك الحالية تلقائيًا قبل الاستبدال.</p>`, 'استبدال واستعادة', 'danger'));
  } catch (err) {
    toast(err.message || 'ملف النسخة الاحتياطية غير صالح', true);
  }
};

document.addEventListener('input', evt => {
  if (evt.target.id === 'query') {
    const pos = evt.target.selectionStart ?? evt.target.value.length;
    term = evt.target.value; cursor = 0;
    const rowsEl = $('#rows');
    if (rowsEl) {
      rowsEl.innerHTML = listRows();
    } else {
      renderApp();
      const qEl = $('#query');
      if (qEl) { qEl.focus(); try { qEl.setSelectionRange(pos, pos); } catch {} }
    }
  }
});

document.addEventListener('change', evt => {
  if (evt.target.id === 'range') { range = Number(evt.target.value); renderApp(); }
  if (evt.target.id === 'logDay') { logDay = evt.target.value || today; if (logDay > today) logDay = today; cursor = 0; renderApp(); }
});

document.addEventListener('keydown', evt => {
  if (evt.key === 'Escape') document.body.classList.remove('open');
  if ((evt.ctrlKey || evt.metaKey) && evt.key.toLowerCase() === 'k' && !popup.open && user && ws && !inPublicPreview) {
    evt.preventDefault(); openFinder(false, false);
  }
});

// --- Boot ---
(async () => {
  try {
    await initFirebase();
    const params = new URLSearchParams(window.location.search);
    publicClubId = params.get('club') || '';
    if (publicClubId) publicPreviewData = await loadPublicClub(publicClubId);

    const { auth } = (await import('./firebase-client.js')).getFirebaseServices();
    onAuthStateChanged(auth, async nextUser => {
      user = nextUser;
      authError = '';
      if (!user) {
        ws = null; regs = []; platformUsers = []; currentAccount = null;
        showLandingView();
        return;
      }
      if (publicClubId && publicClubId !== user.uid) {
        // Keep public view if browsing another club unless user clicks enterApp
        showLandingView();
        return;
      }
      await bootstrapWorkspace();
    });
  } catch (err) {
    console.error(err);
    $('#boot').innerHTML = `<img src="assets/nabd.svg" alt="" width="54"><strong>تعذّر تشغيل المنصة</strong><span>${e(err.message || 'تحقق من الاتصال وأعد تحميل الصفحة.')}</span>`;
  }
})();
