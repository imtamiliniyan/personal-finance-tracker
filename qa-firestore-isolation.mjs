/**
 * QA: Firestore per-user data isolation check.
 *
 * Signs in as two separate accounts and probes every way one account could
 * touch the other's document: get, list, query, create, update, delete —
 * plus unauthenticated access. Run with the dev env loaded:
 *
 *   node --env-file=.env qa-firestore-isolation.mjs
 *
 * Pass ACCOUNT_A_EMAIL / ACCOUNT_A_PASSWORD (and _B_) to reuse existing test
 * accounts; otherwise fresh ones are created.
 */
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut
} from 'firebase/auth';
import {
  getFirestore, doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where, limit
} from 'firebase/firestore';

const cfg = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};

const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};

// Runs an operation and reports whether it was allowed or denied.
async function attempt(fn) {
  try {
    const value = await fn();
    return { allowed: true, value };
  } catch (e) {
    return { allowed: false, code: e.code || '', message: (e.message || '').slice(0, 140) };
  }
}
const denied = (r) => !r.allowed && /permission-denied|insufficient permissions|Missing or insufficient/i.test(r.code + r.message);

function client(name) {
  const app = initializeApp(cfg, name);
  return { app, auth: getAuth(app), db: getFirestore(app) };
}

const stamp = Date.now();
const A = {
  email: process.env.ACCOUNT_A_EMAIL || `qa-iso-a-${stamp}@example.com`,
  password: process.env.ACCOUNT_A_PASSWORD || `Qa!Iso-${stamp}-A`
};
const B = {
  email: process.env.ACCOUNT_B_EMAIL || `qa-iso-b-${stamp}@example.com`,
  password: process.env.ACCOUNT_B_PASSWORD || `Qa!Iso-${stamp}-B`
};

async function auth(c, creds, label) {
  try {
    const cred = await signInWithEmailAndPassword(c.auth, creds.email, creds.password);
    console.log(`  ${label}: signed in as existing account (${creds.email})`);
    return cred.user.uid;
  } catch (e) {
    if (!/user-not-found|invalid-credential|invalid-login/.test(e.code || '')) throw e;
    const cred = await createUserWithEmailAndPassword(c.auth, creds.email, creds.password);
    console.log(`  ${label}: created account (${creds.email})`);
    return cred.user.uid;
  }
}

const ca = client('clientA');
const cb = client('clientB');
const anon = client('clientAnon');

let uidA, uidB;
try {
  console.log('--- signing in ---');
  uidA = await auth(ca, A, 'A');
  uidB = await auth(cb, B, 'B');
  console.log(`  uidA = ${uidA}\n  uidB = ${uidB}\n`);
  if (uidA === uidB) throw new Error('accounts resolved to the same uid');

  const markerA = `A-only-${stamp}`;
  const markerB = `B-only-${stamp}`;
  const docA = () => doc(ca.db, 'users', uidA);
  const docB = () => doc(cb.db, 'users', uidB);

  console.log('--- baseline: each account writes and reads its OWN doc ---');
  const wa = await attempt(() => setDoc(docA(), { data: { secret: markerA, userName: 'Account A' } }, { merge: true }));
  check('A can write its own users/{uidA}', wa.allowed, wa.code || '');
  const wb = await attempt(() => setDoc(docB(), { data: { secret: markerB, userName: 'Account B' } }, { merge: true }));
  check('B can write its own users/{uidB}', wb.allowed, wb.code || '');

  const ra = await attempt(async () => (await getDoc(docA())).data());
  check('A can read its own doc', ra.allowed && ra.value?.data?.secret === markerA,
    ra.allowed ? `secret=${ra.value?.data?.secret}` : ra.code);
  const rb = await attempt(async () => (await getDoc(docB())).data());
  check('B can read its own doc', rb.allowed && rb.value?.data?.secret === markerB,
    rb.allowed ? `secret=${rb.value?.data?.secret}` : rb.code);

  console.log('\n--- cross-account: A -> B ---');
  const p1 = await attempt(async () => (await getDoc(doc(ca.db, 'users', uidB))).data());
  check("A CANNOT get B's document", denied(p1),
    p1.allowed ? `LEAK: read ${JSON.stringify(p1.value).slice(0, 120)}` : p1.code);

  const p2 = await attempt(async () =>
    (await getDocs(collection(ca.db, 'users'))).docs.map((d) => d.id));
  check("A CANNOT list the users collection", denied(p2),
    p2.allowed ? `LEAK: listed ${p2.value.length} docs: ${p2.value.slice(0, 5).join(',')}` : p2.code);

  const p3 = await attempt(async () =>
    (await getDocs(query(collection(ca.db, 'users'), limit(5)))).docs.map((d) => d.id));
  check("A CANNOT run a limited query over users", denied(p3),
    p3.allowed ? `LEAK: ${p3.value.join(',')}` : p3.code);

  const p3b = await attempt(async () =>
    (await getDocs(query(collection(ca.db, 'users'), where('data.userName', '==', 'Account B')))).docs.map((d) => d.id));
  check("A CANNOT query users filtered to B's data", denied(p3b),
    p3b.allowed ? `LEAK: ${p3b.value.join(',')}` : p3b.code);

  const p4 = await attempt(() => setDoc(doc(ca.db, 'users', uidB), { data: { secret: 'tampered-by-A' } }, { merge: true }));
  check("A CANNOT write into B's document", denied(p4),
    p4.allowed ? 'LEAK: write succeeded' : p4.code);

  const p5 = await attempt(() => deleteDoc(doc(ca.db, 'users', uidB)));
  check("A CANNOT delete B's document", denied(p5),
    p5.allowed ? 'LEAK: delete succeeded' : p5.code);

  const p6 = await attempt(() => setDoc(doc(ca.db, 'users', uidB, 'private', 'x'), { x: 1 }));
  check("A CANNOT write a subcollection under B", denied(p6),
    p6.allowed ? 'LEAK: subcollection write succeeded' : p6.code);

  const p7 = await attempt(async () => (await getDoc(doc(ca.db, 'users', uidB, 'private', 'x'))).exists());
  check("A CANNOT read a subcollection under B", denied(p7),
    p7.allowed ? 'LEAK: subcollection read succeeded' : p7.code);

  console.log('\n--- cross-account: B -> A (other direction) ---');
  const q1 = await attempt(async () => (await getDoc(doc(cb.db, 'users', uidA))).data());
  check("B CANNOT get A's document", denied(q1),
    q1.allowed ? `LEAK: read ${JSON.stringify(q1.value).slice(0, 120)}` : q1.code);
  const q2 = await attempt(() => setDoc(doc(cb.db, 'users', uidA), { data: { secret: 'tampered-by-B' } }, { merge: true }));
  check("B CANNOT write into A's document", denied(q2),
    q2.allowed ? 'LEAK: write succeeded' : q2.code);

  console.log('\n--- unauthenticated ---');
  const n1 = await attempt(async () => (await getDoc(doc(anon.db, 'users', uidA))).data());
  check('Signed-out client CANNOT read a user document', denied(n1),
    n1.allowed ? `LEAK: ${JSON.stringify(n1.value).slice(0, 120)}` : n1.code);
  const n2 = await attempt(() => setDoc(doc(anon.db, 'users', uidA), { data: { secret: 'anon' } }, { merge: true }));
  check('Signed-out client CANNOT write a user document', denied(n2), n2.allowed ? 'LEAK' : n2.code);
  const n3 = await attempt(async () => (await getDocs(collection(anon.db, 'users'))).size);
  check('Signed-out client CANNOT list users', denied(n3), n3.allowed ? `LEAK: ${n3.value}` : n3.code);
  const n4 = await attempt(() => setDoc(doc(anon.db, 'anything-else', 'x'), { x: 1 }));
  check('Signed-out client CANNOT write outside /users (catch-all deny)', denied(n4),
    n4.allowed ? 'LEAK: arbitrary collection writable' : n4.code);

  console.log('\n--- integrity after the probes ---');
  const finalB = await attempt(async () => (await getDoc(docB())).data());
  check("B's document was not modified by A's attempts",
    finalB.allowed && finalB.value?.data?.secret === markerB,
    `secret=${finalB.value?.data?.secret}`);
  const finalA = await attempt(async () => (await getDoc(docA())).data());
  check("A's document was not modified by B's attempts",
    finalA.allowed && finalA.value?.data?.secret === markerA,
    `secret=${finalA.value?.data?.secret}`);

  console.log(`\nuidA=${uidA}\nuidB=${uidB}`);
} finally {
  const failed = results.filter((r) => !r.pass);
  console.log(`\n=== ${results.length - failed.length}/${results.length} checks passed ===`);
  if (failed.length) {
    console.log('FAILED:');
    failed.forEach((f) => console.log(' - ' + f.name + ' :: ' + f.detail));
    process.exitCode = 1;
  }
  for (const c of [ca, cb, anon]) {
    try { await signOut(c.auth); } catch {}
    try { await deleteApp(c.app); } catch {}
  }
}
