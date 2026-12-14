import { initializeApp, type FirebaseApp } from 'firebase/app';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/** True when Firebase credentials are configured; otherwise the app runs in local demo mode. */
export const isFirebaseEnabled = Boolean(config.apiKey && config.projectId);

let app: FirebaseApp | null = null;
export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseEnabled) throw new Error('Firebase não configurado');
  if (!app) app = initializeApp(config);
  return app;
}
