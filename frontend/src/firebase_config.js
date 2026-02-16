import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCVq4CNw1kiiYI6Kkoz-p09SxejRXQqdhw",
  authDomain: "studio-9797335750-23776.firebaseapp.com",
  projectId: "studio-9797335750-23776",
  storageBucket: "studio-9797335750-23776.firebasestorage.app",
  messagingSenderId: "279774321908",
  appId: "1:279774321908:web:b3859bb48e9a49666352a1"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
