import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
let serviceAccount;

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    } catch (error) {
        console.error("Error parsing FIREBASE_SERVICE_ACCOUNT env variable:", error);
    }
} else {
    try {
        const require = createRequire(import.meta.url);
        serviceAccount = require("./serviceAccountKey.json");
    } catch (error) {
        console.warn("Local serviceAccountKey.json not found. Make sure FIREBASE_SERVICE_ACCOUNT env variable is set.");
    }
}

// Initialize Firebase only once
if (getApps().length === 0) {
    if (serviceAccount) {
        initializeApp({
            credential: cert(serviceAccount),
        });
    } else {
        console.error("Cannot initialize Firebase: No service account credentials found.");
    }
}

// Export reusable services
export const adminAuth = getAuth();
export const adminDb = getFirestore();