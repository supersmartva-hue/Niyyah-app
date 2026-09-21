import { FirebaseApp, initializeApp } from "firebase/app";
import { Analytics, getAnalytics } from "firebase/analytics";
import { Auth, GoogleAuthProvider, getAuth } from "firebase/auth";

export const DEV_AUTH_BYPASS = import.meta.env.VITE_DEV_AUTH_BYPASS === "true";

// Skip Firebase initialization entirely in dev bypass mode — avoids the
// identitytoolkit.googleapis.com iframe ping that fires with placeholder keys.
let firebaseApp: FirebaseApp;
let analytics: Analytics;
let auth: Auth;
let googleProvider: GoogleAuthProvider;

if (!DEV_AUTH_BYPASS) {
  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  };
  firebaseApp = initializeApp(firebaseConfig);
  analytics = getAnalytics(firebaseApp);
  auth = getAuth(firebaseApp);
  googleProvider = new GoogleAuthProvider();
} else {
  firebaseApp = {} as FirebaseApp;
  analytics = {} as Analytics;
  auth = {} as Auth;
  googleProvider = {} as GoogleAuthProvider;
}

export { firebaseApp, analytics, auth, googleProvider };
