/* Nabd Pro Core Utilities & Constants.
   Calendar dates are inclusive, local, and serialized as YYYY-MM-DD.
   Monetary values are integers in fils (1 unit = 1000 fils). */
const Nabd = (() => {
  const pad = n => String(n).padStart(2, '0');
  const localDay = (d = new Date()) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
  const nowTime = (d = new Date()) => pad(d.getHours()) + ':' + pad(d.getMinutes());
  const shift = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + 86400000 * n).toISOString().slice(0, 10);
  const diff = (from, to) => Math.round((Date.parse(to + 'T12:00:00Z') - Date.parse(from + 'T12:00:00Z')) / 86400000);
  const digits = v => String(v ?? '').replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15));
  const phoneKey = v => digits(v).replace(/\D/g, '').replace(/^(00962|962|0)(?=7\d{8}$)/, '');
  const validPhone = phone => /^\+?[0-9 -]{5,28}$/.test(digits(phone)) && /^\d{5,15}$/.test(digits(phone).replace(/\D/g, ''));
  const makeId = (prefix = 'id') => {
    const rand = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    return (prefix + '_' + rand).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  };
  const clip = (s, max = 100) => String(s ?? '').trim().slice(0, max);
  const clampNum = (v, min = 0, max = 1e9, int = false) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return min;
    const c = Math.min(max, Math.max(min, n));
    return int ? Math.round(c) : Math.round(c * 100) / 100;
  };
  const toFils = v => clampNum(Math.round(Number(digits(v) || 0) * 1000), 0, 1000000000, true);
  const methods = ['نقدي', 'بطاقة', 'تحويل'];
  const currencies = ['د.أ', 'ر.س', 'د.إ', 'ج.م', 'د.ك', 'ر.ع', '$', '€'];
  const planCategories = ['صالة رياضية', 'VIP شامل', 'تدريب شخصي', 'حصص جماعية', 'سيدات', 'شباب', 'يومي'];
  const expenseCategories = ['إيجار', 'رواتب وعمولات', 'كهرباء ومياه', 'صيانة', 'معدات وأجهزة', 'تسويق وإعلانات', 'مشتريات متجر', 'نظافة ومستلزمات', 'أخرى'];
  const productCategories = ['مكملات وبروتين', 'مشروبات وماء', 'ملابس ومعدات', 'تذاكر يومية', 'وجبات صحية', 'أخرى'];
  const staffRoles = ['مدرب شخصي', 'مدرب حصص', 'استقبال', 'إدارة', 'أخصائي تغذية', 'صيانة ونظافة'];
  const classDays = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const classCategories = ['قوة وبناء عضلات', 'كارديو', 'HIIT', 'كروسفت', 'يوغا وبيلاتس', 'كيك بوكسينغ', 'سبيننغ', 'زومبا', 'أخرى'];
  const leadSources = ['زيارة مباشرة', 'واتساب', 'إنستغرام', 'تيك توك', 'إحالة مشترك', 'الموقع العام', 'إعلان ممول', 'أخرى'];
  const leadStatuses = { new: 'جديد', contacted: 'تم التواصل', trial: 'حصة تجريبية', converted: 'تحوّل لمشترك', lost: 'غير مهتم' };
  const registrationStatuses = { new: 'جديد', contacted: 'تم التواصل', approved: 'مقبول (مشترك)', cancelled: 'ملغى' };
  const userAccountStatuses = { active: 'نشط', suspended: 'موقوف' };
  const goals = ['خسارة وزن', 'تضخيم عضلي', 'لياقة وتحمل', 'تنشيف', 'قوة بدنية', 'صحة عامة', 'تأهيل وإصابات'];
  const lockerZones = ['رجالي', 'نسائي', 'VIP', 'رئيسي'];
  const lockerStatuses = { available: 'متاح', occupied: 'محجوز', maintenance: 'صيانة' };
  const announcementTypes = { offer: 'عرض خاص', notice: 'تنبيه إداري', event: 'فعالية وتحدي' };

  const starterPlanTemplates = [
    { name: 'شهري', category: 'صالة رياضية', days: 30, price: 35000, maxFreezeDays: 7, visitsLimit: 0, description: 'دخول مفتوح لصالة الحديد والكارديو لمدة 30 يومًا.', colorIndex: 0, disabled: false, showPublic: true },
    { name: 'ثلاثة أشهر', category: 'صالة رياضية', days: 90, price: 90000, maxFreezeDays: 14, visitsLimit: 0, description: 'خطة ربع سنوية اقتصادية تشمل متابعة التقييم الأولي.', colorIndex: 1, disabled: false, showPublic: true },
    { name: 'ستة أشهر', category: 'VIP شامل', days: 180, price: 160000, maxFreezeDays: 21, visitsLimit: 0, description: 'تشمل الحصص الجماعية وقياس InBody شهريًا.', colorIndex: 2, disabled: false, showPublic: true },
    { name: 'سنوي', category: 'VIP شامل', days: 365, price: 280000, maxFreezeDays: 45, visitsLimit: 0, description: 'أفضل قيمة سنوية شاملة كافة مرافق النادي.', colorIndex: 3, disabled: false, showPublic: true }
  ];

  const defaultProfile = (ownerId = '', managerName = 'مدير النادي', email = '') => ({
    ownerId,
    clubName: 'نادي نبض الرياضي',
    managerName: clip(managerName || 'مدير النادي', 80),
    currency: 'د.أ',
    phone: '',
    whatsapp: '',
    email: clip(email || '', 120),
    address: '',
    hours: 'السبت - الخميس: 6:00 صباحًا - 11:00 مساءً',
    tagline: 'منصتك المتكاملة للياقة والقوة وبناء نمط حياة صحي.',
    announcement: '',
    instagram: '',
    facebook: '',
    publicSiteEnabled: true,
    nextMemberNumber: 1001,
    nextInvoiceNumber: 1
  });

  const emptyWorkspace = (ownerId = '', managerName = 'مدير النادي', email = '') => ({
    profile: defaultProfile(ownerId, managerName, email),
    plans: [],
    members: [],
    visits: [],
    ledger: [],
    expenses: [],
    staff: [],
    classes: [],
    products: [],
    lockers: [],
    leads: [],
    programs: [],
    measurements: [],
    coupons: [],
    announcements: []
  });

  const frozen = (m, day = localDay()) => !!(m && m.resume && m.resume > day);
  function status(m, day = localDay()) {
    if (!m) return 'expired';
    if (m.archived) return 'archived';
    if (frozen(m, day)) return 'frozen';
    const d = diff(day, m.end);
    return d < 0 ? 'expired' : d <= 7 ? 'soon' : 'active';
  }
  const eligible = (m, day = localDay()) => ['active', 'soon'].includes(status(m, day));

  function calcDiscount(priceFils, coupon, today = localDay()) {
    if (!coupon || !coupon.active) return 0;
    if (coupon.expiryDay && coupon.expiryDay < today) return 0;
    if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) return 0;
    if (coupon.kind === 'percent') return Math.min(priceFils, Math.round(priceFils * Math.min(100, coupon.value) / 100));
    return Math.min(priceFils, Math.round(coupon.value));
  }

  function calcBMI(weightKg, heightCm) {
    const w = Number(weightKg), h = Number(heightCm) / 100;
    if (!w || !h || h <= 0) return 0;
    return Math.round((w / (h * h)) * 10) / 10;
  }

  function bmiLabel(bmi) {
    if (!bmi) return '—';
    if (bmi < 18.5) return 'نحافة';
    if (bmi < 25) return 'وزن مثالي';
    if (bmi < 30) return 'زيادة وزن';
    return 'سمنة';
  }

  function calcTDEE({ weight, height, age, gender = 'male', activity = 1.55, goal = 'maintain' }) {
    const w = Number(weight) || 70, h = Number(height) || 170, a = Number(age) || 25;
    const bmr = gender === 'female' ? (10 * w + 6.25 * h - 5 * a - 161) : (10 * w + 6.25 * h - 5 * a + 5);
    const tdee = Math.round(bmr * Number(activity || 1.55));
    const target = goal === 'cut' ? Math.max(1200, tdee - 450) : goal === 'bulk' ? tdee + 350 : tdee;
    const protein = Math.round(w * (goal === 'cut' ? 2.1 : 1.8));
    const fats = Math.round((target * 0.25) / 9);
    const carbs = Math.max(50, Math.round((target - protein * 4 - fats * 9) / 4));
    return { bmr: Math.round(bmr), tdee, target, protein, fats, carbs, bmi: calcBMI(w, h) };
  }

  function formatWaPhone(phone) {
    const p = digits(phone).replace(/\D/g, '');
    if (/^07\d{8}$/.test(p)) return '962' + p.slice(1);
    if (/^05\d{8}$/.test(p)) return '966' + p.slice(1);
    return p.replace(/^00/, '');
  }

  function validateBackup(obj) {
    if (!obj || typeof obj !== 'object' || !obj.profile || typeof obj.profile.clubName !== 'string') {
      throw Error('ملف النسخة الاحتياطية غير صالح');
    }
    const keys = ['plans', 'members', 'visits', 'ledger', 'expenses', 'staff', 'classes', 'products', 'lockers', 'leads', 'programs', 'measurements', 'coupons', 'announcements'];
    for (const k of keys) {
      if (obj[k] !== undefined && !Array.isArray(obj[k])) throw Error('بنية القائمة غير صالحة: ' + k);
    }
    return obj;
  }

  return {
    pad, localDay, nowTime, shift, diff, digits, phoneKey, validPhone, makeId, clip, clampNum, toFils,
    methods, currencies, planCategories, expenseCategories, productCategories, staffRoles, classDays, classCategories,
    leadSources, leadStatuses, registrationStatuses, userAccountStatuses, goals, lockerZones, lockerStatuses, announcementTypes, starterPlanTemplates,
    defaultProfile, emptyWorkspace, frozen, status, eligible, calcDiscount, calcBMI, bmiLabel, calcTDEE, formatWaPhone, validateBackup
  };
})();
if (typeof window !== 'undefined') window.Nabd = Nabd;
if (typeof module !== 'undefined') module.exports = Nabd;
