import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBkKTt-9vsEpStRHJHFo5CkR-2r0Fvt7QE",
  authDomain: "agri-loksewa-nepal.firebaseapp.com",
  projectId: "agri-loksewa-nepal",
  storageBucket: "agri-loksewa-nepal.firebasestorage.app",
  messagingSenderId: "886512303789",
  appId: "1:886512303789:web:3aeefe7e8c061d5678d024",
  measurementId: "G-5E0DVXZD4R"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
