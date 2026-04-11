// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAmXAzrjNpMP9miZn_U49ujRSQq7Eswe4I",
  authDomain: "rmutl-foods.firebaseapp.com",
  projectId: "rmutl-foods",
  storageBucket: "rmutl-foods.firebasestorage.app",
  messagingSenderId: "150858722001",
  appId: "1:150858722001:web:cebc9d9b7f34d1a1b3f3f0",
  measurementId: "G-YZNHWEHR6M"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const db = getFirestore(app);

export default app;
