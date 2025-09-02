// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBQ7w6y5wPunLWvkwxQL16zem0kPFMaPdE",
  authDomain: "fantasyland-rfid.firebaseapp.com",
  projectId: "fantasyland-rfid",
  storageBucket: "fantasyland-rfid.firebasestorage.app",
  messagingSenderId: "517263648658",
  appId: "1:517263648658:web:58f2731360693916b4034b",
  measurementId: "G-0T11E84MLM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

// Initialize Analytics (only in browser environment)
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

export default app;
