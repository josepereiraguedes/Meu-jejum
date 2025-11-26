import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { UserProfile, FastSession } from '../types';
import { DailyWater } from './storage';

// Database Structure:
// users (collection)
//   -> uid (document)
//      -> profile: UserProfile
//      -> water: DailyWater
//      -> currentFast: FastSession
//      -> history: FastSession[] (For MVP scaling. Better to be a subcollection for huge data)

export const CloudService = {
  saveUserData: async (uid: string, data: { user?: UserProfile, water?: DailyWater, currentFast?: FastSession | null, history?: FastSession[] }) => {
    if (!db) return;
    
    try {
        const userRef = doc(db, 'users', uid);
        
        // We use setDoc with merge: true to update only fields provided
        await setDoc(userRef, data, { merge: true });
    } catch (e) {
        console.error("Erro ao salvar na nuvem:", e);
    }
  },

  loadUserData: async (uid: string) => {
    if (!db) return null;

    try {
        const userRef = doc(db, 'users', uid);
        const docSnap = await getDoc(userRef);

        if (docSnap.exists()) {
            return docSnap.data();
        } else {
            return null;
        }
    } catch (e) {
        console.error("Erro ao carregar da nuvem:", e);
        return null;
    }
  }
};