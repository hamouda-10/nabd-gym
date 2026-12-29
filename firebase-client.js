import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  writeBatch,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
});

let app = null;
let auth = null;
let db = null;
let googleProvider = null;
let firebaseConfig = null;
let initPromise = null;

export async function initFirebase() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const res = await fetch('/firebase-applet-config.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('تعذّر تحميل إعدادات Firebase.');
    firebaseConfig = await res.json();
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    if (typeof window !== 'undefined') testConnection();
    return { app, auth, db, googleProvider, firebaseConfig };
  })();
  return initPromise;
}

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}

export function handleFirestoreError(error, operationType, path) {
  const user = auth?.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo: (user?.providerData || []).map(provider => ({
        providerId: provider.providerId ?? null,
        email: provider.email ?? null
      }))
    },
    operationType,
    path: path ?? null
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  const msg = String(errInfo.error || '');
  if (msg.toLowerCase().includes('quota exceeded')) {
    const link = firebaseConfig
      ? `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`
      : '';
    throw new Error('تم تجاوز الحصة اليومية لقاعدة البيانات. يُعاد ضبطها تلقائيًا غدًا.' + (link ? ' ' + link : ''));
  }
  const wrapped = new Error(JSON.stringify(errInfo));
  wrapped.friendlyMessage = msg.includes('Missing or insufficient permissions')
    ? 'لا تملك صلاحية تنفيذ هذه العملية أو البيانات غير مطابقة للقواعد.'
    : 'تعذّر الاتصال بقاعدة البيانات السحابية. تحقق من الإنترنت وأعد المحاولة.';
  throw wrapped;
}

export function getFirebaseServices() {
  return { app, auth, db, googleProvider, firebaseConfig };
}

export async function signInWithGoogle() {
  await initFirebase();
  return signInWithPopup(auth, googleProvider);
}

export async function logOut() {
  await initFirebase();
  return signOut(auth);
}

export {
  onAuthStateChanged,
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
};
