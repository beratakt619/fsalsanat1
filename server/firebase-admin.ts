import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";

// Load .env.local file on Windows
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "..", ".env.local");

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  envContent.split("\n").forEach(line => {
    const [key, ...valueParts] = line.split("=");
    if (key && valueParts.length > 0) {
      process.env[key.trim()] = valueParts.join("=").trim();
    }
  });
}

// Initialize Firebase Admin SDK with service account credentials
if (!admin.apps.length) {
  try {
    let credential;
    
    // Try to use service account from environment variable
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      try {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        credential = admin.credential.cert(serviceAccount);
      } catch (parseError) {
        console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT:", parseError);
        throw new Error("Invalid FIREBASE_SERVICE_ACCOUNT format");
      }
    } else {
      throw new Error("FIREBASE_SERVICE_ACCOUNT environment variable not set");
    }
    
    const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
    const storageBucket = process.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`;
    
    admin.initializeApp({
      credential: credential,
      projectId: projectId,
      storageBucket: storageBucket,
    });
    
    console.log("Firebase Admin initialized successfully");
  } catch (error) {
    console.error("Error initializing Firebase Admin:", error);
    process.exit(1);
  }
}

export const firebaseAdmin = admin;
export const firestore = admin.firestore();
export const auth = admin.auth();
export const bucket = admin.storage().bucket();
