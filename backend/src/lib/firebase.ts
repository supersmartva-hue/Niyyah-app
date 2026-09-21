import "dotenv/config";
import admin from "firebase-admin";

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!admin.apps.length && projectId && clientEmail && privateKey) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
    });
  } catch (err) {
    // Placeholder/invalid credentials (e.g. fresh .env.example copy) shouldn't
    // crash the server — real auth requests will simply fail until fixed.
    console.warn("Firebase Admin not initialized: invalid credentials.", (err as Error).message);
  }
}

export const firebaseAdmin = admin;
