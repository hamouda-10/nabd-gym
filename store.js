import {
  getFirebaseServices,
  OperationType,
  handleFirestoreError,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  writeBatch,
  serverTimestamp
} from './firebase-client.js';

const { clip, clampNum, localDay, defaultProfile, emptyWorkspace } = window.Nabd;

export const SUBCOLLECTIONS = [
  'plans', 'members', 'visits', 'ledger', 'expenses', 'staff',
  'classes', 'products', 'lockers', 'leads', 'programs',
  'measurements', 'coupons', 'announcements'
];

const validId = id => String(id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
const dayOrDefault = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : localDay();
const optDay = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : '';
const timeOrDefault = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? v : '18:00';
const validMethod = v => ['نقدي', 'بطاقة', 'تحويل'].includes(v) ? v : 'نقدي';
const validCurrency = v => ['د.أ', 'ر.س', 'د.إ', 'ج.م', 'د.ك', 'ر.ع', '$', '€'].includes(v) ? v : 'د.أ';

function sanitizeProfile(data, uid, isCreate) {
  const out = {
    ownerId: uid,
    clubName: clip(data.clubName || 'نادي نبض الرياضي', 80) || 'نادي نبض الرياضي',
    managerName: clip(data.managerName || 'مدير النادي', 80) || 'مدير النادي',
    currency: validCurrency(data.currency),
    phone: clip(data.phone || '', 30),
    whatsapp: clip(data.whatsapp || '', 30),
    email: clip(data.email || '', 120),
    address: clip(data.address || '', 200),
    hours: clip(data.hours || '', 160),
    tagline: clip(data.tagline || '', 220),
    announcement: clip(data.announcement || '', 300),
    instagram: clip(data.instagram || '', 120),
    facebook: clip(data.facebook || '', 120),
    publicSiteEnabled: Boolean(data.publicSiteEnabled),
    nextMemberNumber: clampNum(data.nextMemberNumber ?? 1001, 1000, 10000000, true),
    nextInvoiceNumber: clampNum(data.nextInvoiceNumber ?? 1, 1, 100000000, true),
    updatedAt: serverTimestamp()
  };
  if (isCreate) out.createdAt = serverTimestamp();
  return out;
}

export function sanitizeEntity(col, raw, uid, isCreate) {
  const base = { ownerId: uid };
  let out = {};
  switch (col) {
    case 'plans':
      out = {
        ...base,
        name: clip(raw.name || 'باقة', 60) || 'باقة',
        category: clip(raw.category || 'صالة رياضية', 40) || 'صالة رياضية',
        days: clampNum(raw.days ?? 30, 1, 3650, true),
        price: clampNum(raw.price ?? 0, 0, 1000000000, true),
        maxFreezeDays: clampNum(raw.maxFreezeDays ?? 0, 0, 365, true),
        visitsLimit: clampNum(raw.visitsLimit ?? 0, 0, 10000, true),
        description: clip(raw.description || '', 300),
        colorIndex: clampNum(raw.colorIndex ?? 0, 0, 10, true),
        disabled: Boolean(raw.disabled),
        showPublic: Boolean(raw.showPublic)
      };
      break;
    case 'members':
      out = {
        ...base,
        memberNo: clampNum(raw.memberNo ?? 1001, 1, 100000000, true),
        name: clip(raw.name || 'مشترك', 80),
        phone: clip(raw.phone || '00000', 30),
        email: clip(raw.email || '', 120),
        gender: ['male', 'female', ''].includes(raw.gender) ? raw.gender : '',
        birthDate: optDay(raw.birthDate),
        emergencyContact: clip(raw.emergencyContact || '', 80),
        goal: clip(raw.goal || '', 60),
        planId: clip(raw.planId || '', 128),
        planName: clip(raw.planName || '', 60),
        joined: dayOrDefault(raw.joined),
        end: dayOrDefault(raw.end),
        resume: optDay(raw.resume),
        trainerId: clip(raw.trainerId || '', 128),
        lockerNo: clip(raw.lockerNo || '', 20),
        note: clip(raw.note || '', 500),
        balanceDue: clampNum(raw.balanceDue ?? 0, 0, 1000000000, true),
        archived: Boolean(raw.archived)
      };
      break;
    case 'visits':
      return {
        ...base,
        memberId: clip(raw.memberId || '', 128),
        memberNo: clampNum(raw.memberNo ?? 1, 1, 100000000, true),
        memberName: clip(raw.memberName || 'مشترك', 80) || 'مشترك',
        day: dayOrDefault(raw.day),
        time: timeOrDefault(raw.time),
        note: clip(raw.note || '', 200),
        createdAt: serverTimestamp()
      };
    case 'ledger':
      return {
        ...base,
        invoiceNo: clampNum(raw.invoiceNo ?? 1, 1, 100000000, true),
        memberId: clip(raw.memberId || '', 128),
        memberName: clip(raw.memberName || '', 80),
        type: clip(raw.type || 'اشتراك', 40) || 'اشتراك',
        category: clip(raw.category || 'عضويات', 40) || 'عضويات',
        description: clip(raw.description || '', 240),
        planName: clip(raw.planName || '', 80),
        startDay: optDay(raw.startDay),
        endDay: optDay(raw.endDay),
        price: clampNum(raw.price ?? 0, 0, 1000000000, true),
        discount: clampNum(raw.discount ?? 0, 0, 1000000000, true),
        couponCode: clip(raw.couponCode || '', 40),
        paid: clampNum(raw.paid ?? 0, 0, 1000000000, true),
        method: validMethod(raw.method),
        day: dayOrDefault(raw.day),
        createdAt: serverTimestamp()
      };
    case 'expenses':
      out = {
        ...base,
        title: clip(raw.title || 'مصروف', 100) || 'مصروف',
        category: clip(raw.category || 'أخرى', 40) || 'أخرى',
        amount: clampNum(raw.amount ?? 0, 0, 1000000000, true),
        method: validMethod(raw.method),
        day: dayOrDefault(raw.day),
        vendor: clip(raw.vendor || '', 80),
        note: clip(raw.note || '', 300)
      };
      break;
    case 'staff':
      out = {
        ...base,
        name: clip(raw.name || 'مدرب', 80),
        role: clip(raw.role || 'مدرب شخصي', 40) || 'مدرب شخصي',
        specialty: clip(raw.specialty || '', 80),
        phone: clip(raw.phone || '', 30),
        salary: clampNum(raw.salary ?? 0, 0, 1000000000, true),
        commission: clampNum(raw.commission ?? 0, 0, 100),
        bio: clip(raw.bio || '', 300),
        active: Boolean(raw.active ?? true),
        showPublic: Boolean(raw.showPublic)
      };
      break;
    case 'classes':
      out = {
        ...base,
        name: clip(raw.name || 'حصة', 80) || 'حصة',
        category: clip(raw.category || 'لياقة', 40),
        dayOfWeek: clip(raw.dayOfWeek || 'السبت', 20) || 'السبت',
        startTime: timeOrDefault(raw.startTime),
        durationMin: clampNum(raw.durationMin ?? 60, 10, 480, true),
        room: clip(raw.room || '', 50),
        trainerId: clip(raw.trainerId || '', 128),
        trainerName: clip(raw.trainerName || '', 80),
        capacity: clampNum(raw.capacity ?? 20, 1, 500, true),
        enrolledIds: Array.isArray(raw.enrolledIds) ? raw.enrolledIds.map(x => String(x)).filter(Boolean).slice(0, 100) : [],
        price: clampNum(raw.price ?? 0, 0, 1000000000, true),
        showPublic: Boolean(raw.showPublic)
      };
      break;
    case 'products':
      out = {
        ...base,
        name: clip(raw.name || 'منتج', 80) || 'منتج',
        category: clip(raw.category || 'أخرى', 40) || 'أخرى',
        sku: clip(raw.sku || '', 40),
        costPrice: clampNum(raw.costPrice ?? 0, 0, 1000000000, true),
        salePrice: clampNum(raw.salePrice ?? 0, 0, 1000000000, true),
        stock: clampNum(raw.stock ?? 0, 0, 1000000, true),
        minStock: clampNum(raw.minStock ?? 5, 0, 1000000, true),
        active: Boolean(raw.active ?? true)
      };
      break;
    case 'lockers':
      out = {
        ...base,
        number: clip(raw.number || '1', 20) || '1',
        zone: clip(raw.zone || 'رجالي', 40) || 'رجالي',
        status: ['available', 'occupied', 'maintenance'].includes(raw.status) ? raw.status : 'available',
        memberId: clip(raw.memberId || '', 128),
        memberName: clip(raw.memberName || '', 80),
        monthlyFee: clampNum(raw.monthlyFee ?? 0, 0, 1000000000, true),
        endDay: optDay(raw.endDay),
        note: clip(raw.note || '', 200)
      };
      break;
    case 'leads':
      out = {
        ...base,
        name: clip(raw.name || 'مهتم', 80),
        phone: clip(raw.phone || '00000', 30),
        source: clip(raw.source || 'زيارة مباشرة', 40),
        status: ['new', 'contacted', 'trial', 'converted', 'lost'].includes(raw.status) ? raw.status : 'new',
        interest: clip(raw.interest || '', 80),
        followUpDay: optDay(raw.followUpDay),
        note: clip(raw.note || '', 300)
      };
      break;
    case 'programs':
      out = {
        ...base,
        title: clip(raw.title || 'برنامج', 100) || 'برنامج',
        kind: raw.kind === 'nutrition' ? 'nutrition' : 'workout',
        level: clip(raw.level || '', 40),
        goal: clip(raw.goal || '', 60),
        calories: clampNum(raw.calories ?? 0, 0, 20000, true),
        protein: clampNum(raw.protein ?? 0, 0, 1000, true),
        carbs: clampNum(raw.carbs ?? 0, 0, 2000, true),
        fats: clampNum(raw.fats ?? 0, 0, 1000, true),
        content: clip(raw.content || '-', 4000) || '-',
        assignedMemberIds: Array.isArray(raw.assignedMemberIds) ? raw.assignedMemberIds.map(x => String(x)).filter(Boolean).slice(0, 100) : []
      };
      break;
    case 'measurements':
      return {
        ...base,
        memberId: clip(raw.memberId || '', 128),
        memberName: clip(raw.memberName || 'مشترك', 80) || 'مشترك',
        day: dayOrDefault(raw.day),
        weight: clampNum(raw.weight ?? 70, 10, 400),
        height: clampNum(raw.height ?? 170, 50, 260),
        bodyFat: clampNum(raw.bodyFat ?? 1, 1, 80),
        muscleMass: clampNum(raw.muscleMass ?? 1, 1, 200),
        waist: clampNum(raw.waist ?? 20, 20, 250),
        chest: clampNum(raw.chest ?? 20, 20, 250),
        arms: clampNum(raw.arms ?? 10, 10, 100),
        bmi: clampNum(raw.bmi ?? 20, 5, 100),
        note: clip(raw.note || '', 200),
        createdAt: serverTimestamp()
      };
    case 'coupons':
      out = {
        ...base,
        code: String(raw.code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30),
        kind: raw.kind === 'fixed' ? 'fixed' : 'percent',
        value: clampNum(raw.value ?? 0, 0, 1000000000, true),
        maxUses: clampNum(raw.maxUses ?? 0, 0, 1000000, true),
        usedCount: clampNum(raw.usedCount ?? 0, 0, 1000000, true),
        expiryDay: optDay(raw.expiryDay),
        active: Boolean(raw.active ?? true)
      };
      break;
    case 'announcements':
      out = {
        ...base,
        title: clip(raw.title || 'إعلان', 100) || 'إعلان',
        body: clip(raw.body || '', 600),
        type: ['offer', 'notice', 'event'].includes(raw.type) ? raw.type : 'notice',
        pinned: Boolean(raw.pinned),
        showPublic: Boolean(raw.showPublic),
        day: dayOrDefault(raw.day)
      };
      break;
  }
  out.updatedAt = serverTimestamp();
  if (isCreate) out.createdAt = serverTimestamp();
  return out;
}

export async function loadWorkspace(user) {
  const { db } = getFirebaseServices();
  const uid = user.uid;
  const clubPath = `clubs/${uid}`;
  const clubRef = doc(db, 'clubs', uid);
  let profileData = null;

  try {
    const snap = await getDoc(clubRef);
    if (snap.exists()) {
      profileData = snap.data();
    } else {
      const initial = defaultProfile(uid, user.displayName || 'مدير النادي', user.email || '');
      const payload = sanitizeProfile(initial, uid, true);
      await setDoc(clubRef, payload);
      profileData = { ...initial, createdAt: null, updatedAt: null };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, clubPath);
  }

  const ws = emptyWorkspace(uid, user.displayName, user.email);
  ws.profile = { ...ws.profile, ...profileData, ownerId: uid };

  await Promise.all(SUBCOLLECTIONS.map(async col => {
    const path = `clubs/${uid}/${col}`;
    try {
      const q = query(collection(db, 'clubs', uid, col), where('ownerId', '==', uid), limit(500));
      const snap = await getDocs(q);
      ws[col] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }));

  // Sort newest first in memory (zero extra composite index requirements)
  ws.members.sort((a, b) => (b.memberNo || 0) - (a.memberNo || 0));
  ws.visits.sort((a, b) => (b.day + ' ' + b.time).localeCompare(a.day + ' ' + a.time));
  ws.ledger.sort((a, b) => (b.invoiceNo || 0) - (a.invoiceNo || 0));
  ws.expenses.sort((a, b) => (b.day || '').localeCompare(a.day || ''));
  ws.measurements.sort((a, b) => (b.day || '').localeCompare(a.day || ''));
  ws.announcements.sort((a, b) => Number(b.pinned) - Number(a.pinned) || (b.day || '').localeCompare(a.day || ''));
  ws.lockers.sort((a, b) => String(a.number).localeCompare(String(b.number), 'en', { numeric: true }));
  return ws;
}

export async function saveProfile(uid, profile) {
  const { db } = getFirebaseServices();
  const path = `clubs/${uid}`;
  const ref = doc(db, 'clubs', uid);
  try {
    const payload = sanitizeProfile(profile, uid, false);
    await updateDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function syncPublicClub(uid, ws) {
  const { db } = getFirebaseServices();
  const path = `publicClubs/${uid}`;
  const p = ws.profile;
  const payload = {
    ownerId: uid,
    clubName: clip(p.clubName || 'نادي نبض الرياضي', 80),
    currency: validCurrency(p.currency),
    tagline: clip(p.tagline || '', 220),
    hours: clip(p.hours || '', 160),
    address: clip(p.address || '', 200),
    phone: clip(p.phone || '', 30),
    whatsapp: clip(p.whatsapp || '', 30),
    announcement: clip(p.announcement || '', 300),
    instagram: clip(p.instagram || '', 120),
    facebook: clip(p.facebook || '', 120),
    publicSiteEnabled: Boolean(p.publicSiteEnabled),
    plansSummary: ws.plans.filter(x => !x.disabled && x.showPublic).slice(0, 25).map(x => ({
      name: clip(x.name, 60),
      category: clip(x.category, 40),
      days: Number(x.days) || 30,
      price: Number(x.price) || 0,
      description: clip(x.description || '', 200)
    })),
    classesSummary: ws.classes.filter(x => x.showPublic).slice(0, 40).map(x => ({
      name: clip(x.name, 80),
      category: clip(x.category || '', 40),
      dayOfWeek: clip(x.dayOfWeek, 20),
      startTime: clip(x.startTime, 5),
      durationMin: Number(x.durationMin) || 60,
      trainerName: clip(x.trainerName || '', 80),
      room: clip(x.room || '', 50)
    })),
    trainersSummary: ws.staff.filter(x => x.active && x.showPublic).slice(0, 25).map(x => ({
      name: clip(x.name, 80),
      role: clip(x.role, 40),
      specialty: clip(x.specialty || '', 80),
      bio: clip(x.bio || '', 200)
    })),
    productsSummary: ws.products.filter(x => x.active).slice(0, 30).map(x => ({
      name: clip(x.name, 80),
      category: clip(x.category || 'أخرى', 40),
      salePrice: Number(x.salePrice) || 0,
      inStock: (Number(x.stock) || 0) > 0
    })),
    updatedAt: serverTimestamp()
  };
  try {
    await setDoc(doc(db, 'publicClubs', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadPublicClub(clubId) {
  const { db } = getFirebaseServices();
  const id = validId(clubId);
  if (!id) return null;
  try {
    const snap = await getDoc(doc(db, 'publicClubs', id));
    return snap.exists() ? snap.data() : null;
  } catch {
    return null;
  }
}

export async function createItem(uid, col, id, raw) {
  const { db } = getFirebaseServices();
  const docId = validId(id);
  const path = `clubs/${uid}/${col}/${docId}`;
  const payload = sanitizeEntity(col, raw, uid, true);
  try {
    await setDoc(doc(db, 'clubs', uid, col, docId), payload);
    const clean = { ...payload };
    delete clean.createdAt;
    delete clean.updatedAt;
    return { id: docId, ...clean, ownerId: uid };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateItem(uid, col, id, fullObj) {
  const { db } = getFirebaseServices();
  const docId = validId(id);
  const path = `clubs/${uid}/${col}/${docId}`;
  const payload = sanitizeEntity(col, fullObj, uid, false);
  delete payload.ownerId; // immutable on update
  const patch = { ...payload };
  delete patch.createdAt;
  try {
    await updateDoc(doc(db, 'clubs', uid, col, docId), patch);
    return { id: docId, ...fullObj };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteItem(uid, col, id) {
  const { db } = getFirebaseServices();
  const docId = validId(id);
  const path = `clubs/${uid}/${col}/${docId}`;
  try {
    await deleteDoc(doc(db, 'clubs', uid, col, docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function resetPlatformToZero(uid, currentWs, user) {
  const { db } = getFirebaseServices();
  const refsToDelete = [];
  for (const col of SUBCOLLECTIONS) {
    for (const item of (currentWs[col] || [])) {
      refsToDelete.push(doc(db, 'clubs', uid, col, validId(item.id)));
    }
  }
  // Delete in safe batches of 400
  for (let i = 0; i < refsToDelete.length; i += 400) {
    const batch = writeBatch(db);
    for (const r of refsToDelete.slice(i, i + 400)) batch.delete(r);
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `clubs/${uid}`);
    }
  }
  const freshProfile = defaultProfile(uid, user.displayName || currentWs.profile.managerName, user.email || currentWs.profile.email);
  freshProfile.clubName = currentWs.profile.clubName || 'نادي نبض الرياضي';
  await saveProfile(uid, freshProfile);
  const freshWs = emptyWorkspace(uid, freshProfile.managerName, freshProfile.email);
  freshWs.profile = freshProfile;
  await syncPublicClub(uid, freshWs);
  return freshWs;
}

export async function restoreWorkspaceFromBackup(uid, backup, currentWs, user) {
  await resetPlatformToZero(uid, currentWs, user);
  const { db } = getFirebaseServices();
  const prof = sanitizeProfile({ ...defaultProfile(uid, user.displayName, user.email), ...backup.profile }, uid, false);
  await updateDoc(doc(db, 'clubs', uid), prof);

  const ops = [];
  for (const col of SUBCOLLECTIONS) {
    for (const item of (backup[col] || [])) {
      const id = validId(item.id || (col + '_' + Math.random().toString(36).slice(2, 10)));
      ops.push({ ref: doc(db, 'clubs', uid, col, id), data: sanitizeEntity(col, item, uid, true) });
    }
  }
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    for (const op of ops.slice(i, i + 400)) batch.set(op.ref, op.data);
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `clubs/${uid}`);
    }
  }
  const reloaded = await loadWorkspace(user);
  await syncPublicClub(uid, reloaded);
  return reloaded;
}

// --- Public Website Registrations Inbox ---
export async function submitPublicRegistration(clubId, raw) {
  const { db } = getFirebaseServices();
  const cid = validId(clubId);
  if (!cid) throw new Error('معرّف النادي غير صالح');
  const regId = validId('reg_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36));
  const path = `publicClubs/${cid}/registrations/${regId}`;
  const payload = {
    ownerId: cid,
    name: clip(raw.name || '', 80),
    phone: clip(raw.phone || '', 30),
    email: clip(raw.email || '', 120),
    planName: clip(raw.planName || '', 80),
    goal: clip(raw.goal || '', 60),
    note: clip(raw.note || '', 400),
    source: clip(raw.source || 'الموقع العام', 40),
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  try {
    await setDoc(doc(db, 'publicClubs', cid, 'registrations', regId), payload);
    return regId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function loadRegistrations(uid) {
  const { db } = getFirebaseServices();
  const path = `publicClubs/${uid}/registrations`;
  try {
    const q = query(collection(db, 'publicClubs', uid, 'registrations'), where('ownerId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateRegistration(uid, regId, current, patch) {
  const { db } = getFirebaseServices();
  const rid = validId(regId);
  const path = `publicClubs/${uid}/registrations/${rid}`;
  const status = ['new', 'contacted', 'approved', 'cancelled'].includes(patch.status ?? current.status)
    ? (patch.status ?? current.status)
    : 'new';
  const payload = {
    status,
    note: clip(patch.note ?? current.note ?? '', 400),
    planName: clip(patch.planName ?? current.planName ?? '', 80),
    goal: clip(patch.goal ?? current.goal ?? '', 60),
    updatedAt: serverTimestamp()
  };
  try {
    await updateDoc(doc(db, 'publicClubs', uid, 'registrations', rid), payload);
    return { ...current, status: payload.status, note: payload.note, planName: payload.planName, goal: payload.goal };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteRegistration(uid, regId) {
  const { db } = getFirebaseServices();
  const rid = validId(regId);
  const path = `publicClubs/${uid}/registrations/${rid}`;
  try {
    await deleteDoc(doc(db, 'publicClubs', uid, 'registrations', rid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Platform Users Registry (Google-authenticated accounts) ---
export const PLATFORM_ADMIN_EMAIL = 'hamouda3x@gmail.com';

export async function upsertPlatformUser(user, clubName = '', memberCount = 0) {
  const { db } = getFirebaseServices();
  const uid = validId(user.uid);
  const path = `platformUsers/${uid}`;
  const ref = doc(db, 'platformUsers', uid);
  const isAdmin = String(user.email || '').toLowerCase() === PLATFORM_ADMIN_EMAIL && user.emailVerified === true;
  const safeName = clip(user.displayName || user.email || 'مستخدم Google', 80) || 'مستخدم';
  const safePhoto = clip(user.photoURL || '', 500);
  const safeClub = clip(clubName || 'نادي نبض الرياضي', 80);
  const safeCount = clampNum(memberCount || 0, 0, 1000000, true);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = {
        uid,
        displayName: safeName,
        email: clip(user.email || '', 120),
        photoURL: safePhoto,
        clubName: safeClub,
        role: isAdmin ? 'admin' : 'owner',
        status: 'active',
        memberCount: safeCount,
        notes: '',
        lastSeenAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await setDoc(ref, payload);
      return { ...payload, lastSeenAt: null, createdAt: null, updatedAt: null };
    } else {
      await updateDoc(ref, {
        displayName: safeName,
        photoURL: safePhoto,
        clubName: safeClub,
        memberCount: safeCount,
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { ...snap.data(), displayName: safeName, photoURL: safePhoto, clubName: safeClub, memberCount: safeCount };
    }
  } catch (err) {
    // Non-fatal fallback only if network blips; still log clearly
    console.error('platformUsers sync error:', err);
    return null;
  }
}

export async function loadPlatformUsers() {
  const { db } = getFirebaseServices();
  const path = 'platformUsers';
  try {
    const q = query(collection(db, 'platformUsers'), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.lastSeenAt?.seconds || 0) - (a.lastSeenAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminUpdatePlatformUser(targetUid, current, patch) {
  const { db } = getFirebaseServices();
  const uid = validId(targetUid);
  const path = `platformUsers/${uid}`;
  const status = patch.status === 'suspended' ? 'suspended' : 'active';
  const payload = {
    status,
    notes: clip(patch.notes ?? current.notes ?? '', 400),
    updatedAt: serverTimestamp()
  };
  try {
    await updateDoc(doc(db, 'platformUsers', uid), payload);
    return { ...current, status: payload.status, notes: payload.notes };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeletePlatformUser(targetUid) {
  const { db } = getFirebaseServices();
  const uid = validId(targetUid);
  const path = `platformUsers/${uid}`;
  try {
    await deleteDoc(doc(db, 'platformUsers', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

