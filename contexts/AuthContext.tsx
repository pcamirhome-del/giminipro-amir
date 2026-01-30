import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User 
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { AppUser } from '../types';

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  login: (name: string, pass: string) => Promise<void>;
  signup: (name: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Helper to spoof email from username
  const getEmail = (name: string) => {
    if (name.toLowerCase() === 'admin') return 'admin@geminiapp.com';
    return `${name.toLowerCase().replace(/\s+/g, '')}@geminiapp.com`;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Fetch extra data from Firestore
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userDocRef);
        
        if (userSnap.exists()) {
           const userData = userSnap.data() as AppUser;
           setUser(userData);
           // Set online
           updateDoc(userDocRef, { isOnline: true, lastSeen: Date.now() });
        } else {
           // Fallback if doc missing
           const newUser: AppUser = {
             uid: firebaseUser.uid,
             name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
             email: firebaseUser.email || '',
             role: 'user',
             isOnline: true,
             lastSeen: Date.now()
           };
           setUser(newUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    // Cleanup presence on unmount (rough approximation)
    const handleUnload = () => {
       if (auth.currentUser) {
          const userDocRef = doc(db, 'users', auth.currentUser.uid);
          // We can't await here reliably, but we try
          navigator.sendBeacon && navigator.sendBeacon('/api/presence', JSON.stringify({uid: auth.currentUser.uid})); 
       }
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
        unsubscribe();
        window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);

  const login = async (name: string, pass: string) => {
    const email = getEmail(name);
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const signup = async (name: string, pass: string) => {
    const email = getEmail(name);
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    
    const role = name.toLowerCase() === 'admin' ? 'admin' : 'user';
    
    const newUser: AppUser = {
      uid: cred.user.uid,
      name: name,
      email: email,
      role: role,
      isOnline: true,
      lastSeen: Date.now()
    };
    
    await setDoc(doc(db, 'users', cred.user.uid), newUser);
    setUser(newUser);
  };

  const logout = async () => {
    if (user) {
        await updateDoc(doc(db, 'users', user.uid), { isOnline: false, lastSeen: Date.now() });
    }
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};