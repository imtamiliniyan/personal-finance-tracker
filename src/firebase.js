import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.FIREBASE_API_KEY || "",
  authDomain: import.meta.env.FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.FIREBASE_APP_ID || ""
};

export const isFirebaseConfigured = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey.length > 5 &&
  !firebaseConfig.apiKey.includes("your_api_key")
);

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
    db = getFirestore(app);
    enableIndexedDbPersistence(db).catch((err) => {
      console.warn("Firestore offline persistence notice:", err.code);
    });
  } catch (e) {
    console.error("Firebase init error:", e);
  }
}

export { app, auth, db, GoogleAuthProvider };
