import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as firebaseSignOut, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyD33sBALsdpw5hNzH1LpvrEQ4f14KkCLeg",
  authDomain: "meu-jejum-8e823.firebaseapp.com",
  projectId: "meu-jejum-8e823",
  storageBucket: "meu-jejum-8e823.firebasestorage.app",
  messagingSenderId: "453805025898",
  appId: "1:453805025898:web:4eb4eb6d1829f290dbf813"
};

let app: FirebaseApp;
let auth: Auth | undefined;
let db: Firestore | undefined;
let googleProvider: GoogleAuthProvider | undefined;

try {
  // Singleton pattern for Firebase App to avoid "Firebase App named '[DEFAULT]' already exists" error
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }

  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  
} catch (e) {
  console.error("Erro ao inicializar Firebase:", e);
}

export { auth, db, googleProvider };

export const signInWithGoogle = async () => {
    if (!auth || !googleProvider) throw new Error("Firebase não inicializado corretamente. Verifique o console.");
    try {
        const result = await signInWithPopup(auth, googleProvider);
        return result.user;
    } catch (error) {
        console.error("Login Error:", error);
        throw error;
    }
};

export const logout = async () => {
    if (!auth) return;
    await firebaseSignOut(auth);
};