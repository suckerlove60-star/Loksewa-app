import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as fbSignOut, 
  updateProfile,
  sendPasswordResetEmail,
  User
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
const isRealFirebaseConfigured = true;
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  loginAsDemoAdmin: () => void;
  loginAsDemoStudent: () => void;
  updateUserRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LS_USER_KEY = 'agri_user_profile';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(LS_USER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // If it's a demo or local mock user, clear it now so real Firebase auth can be tested
        if (
          !parsed?.email ||
          parsed?.uid?.startsWith('admin-demo') || 
          parsed?.uid?.startsWith('student-demo') || 
          parsed?.uid?.startsWith('local_user')
        ) {
          localStorage.removeItem(LS_USER_KEY);
          return null;
        }
        return parsed;
      }
      return null;
    } catch {
      localStorage.removeItem(LS_USER_KEY);
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Listen to Firebase Auth if initialized
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser: User | null) => {
      if (fbUser) {
        let role: UserRole = 'user';
        let displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'User';

        // Check Firestore user doc
        if (db) {
          try {
            const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
            const isTargetAdminEmail = fbUser.email?.toLowerCase() === 'aashishmandal02567@gmail.com';

            if (userDoc.exists()) {
              const data = userDoc.data();
              if (isTargetAdminEmail) {
                role = 'admin';
                if (data.role !== 'admin') {
                  setDoc(doc(db, 'users', fbUser.uid), { role: 'admin' }, { merge: true }).catch(() => {});
                }
              } else {
                role = data.role === 'admin' ? 'admin' : 'user';
              }
              displayName = data.displayName || displayName;
            } else {
              // Initial user doc creation
              if (isTargetAdminEmail) {
                role = 'admin';
              }
              await setDoc(doc(db, 'users', fbUser.uid), {
                uid: fbUser.uid,
                email: fbUser.email,
                displayName,
                role,
                createdAt: new Date().toISOString()
              });
            }
          } catch (e) {
            console.warn('Could not read user profile from firestore:', e);
          }
        }

        const profile: UserProfile = {
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName,
          role,
          photoURL: fbUser.photoURL || undefined
        };

        setUser(profile);
        localStorage.setItem(LS_USER_KEY, JSON.stringify(profile));
      } else {
        // Logged out in Firebase: clean up local user state
        localStorage.removeItem(LS_USER_KEY);
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, pass: string) => {
    if (auth && isRealFirebaseConfigured) {
      try {
        await signInWithEmailAndPassword(auth, email, pass);
        return;
      } catch (err: any) {
        console.warn('Firebase login failed:', err.message);
        throw err;
      }
    } else {
      // Local fallback mode when Firebase credentials are not yet configured in .env
      const isTargetAdminEmail = email.toLowerCase() === 'aashishmandal02567@gmail.com' || email.toLowerCase().includes('admin');
      const profile: UserProfile = {
        uid: `local_user_${Date.now()}`,
        email,
        displayName: email.split('@')[0] || 'User',
        role: isTargetAdminEmail ? 'admin' : 'user'
      };
      setUser(profile);
      localStorage.setItem(LS_USER_KEY, JSON.stringify(profile));
    }
  };

  const register = async (email: string, pass: string, name: string) => {
    const isTargetAdmin = email.toLowerCase() === 'aashishmandal02567@gmail.com';
    const role: UserRole = isTargetAdmin ? 'admin' : 'user';

    if (auth && isRealFirebaseConfigured) {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(cred.user, { displayName: name });
      
      if (db) {
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          email,
          displayName: name,
          role,
          createdAt: new Date().toISOString()
        });
      }
    } else {
      const profile: UserProfile = {
        uid: `local_user_${Date.now()}`,
        email,
        displayName: name,
        role
      };
      setUser(profile);
      localStorage.setItem(LS_USER_KEY, JSON.stringify(profile));
    }
  };

  const logout = async () => {
    localStorage.removeItem(LS_USER_KEY);
    setUser(null);
    if (auth && isRealFirebaseConfigured) {
      try {
        await fbSignOut(auth);
      } catch (e) {
        console.warn('Signout error:', e);
      }
    }
  };

  const resetPassword = async (email: string) => {
    if (auth && isRealFirebaseConfigured) {
      await sendPasswordResetEmail(auth, email);
    }
  };

  // Safe developer demo switches allowing full testing of mobile Admin & Student UI
  const loginAsDemoAdmin = () => {
    const adminUser: UserProfile = {
      uid: 'admin-demo-user-01',
      email: 'admin@agriloksewa.gov.np',
      displayName: 'Loksewa Admin (व्यवस्थापक)',
      role: 'admin'
    };
    setUser(adminUser);
    localStorage.setItem(LS_USER_KEY, JSON.stringify(adminUser));
  };

  const loginAsDemoStudent = () => {
    const studentUser: UserProfile = {
      uid: 'student-demo-user-02',
      email: 'student@agriloksewa.gov.np',
      displayName: 'Agriculture Aspirant (परीक्षार्थी)',
      role: 'user'
    };
    setUser(studentUser);
    localStorage.setItem(LS_USER_KEY, JSON.stringify(studentUser));
  };

  const updateUserRole = (role: UserRole) => {
    if (user) {
      const updated = { ...user, role };
      setUser(updated);
      localStorage.setItem(LS_USER_KEY, JSON.stringify(updated));
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      resetPassword,
      loginAsDemoAdmin,
      loginAsDemoStudent,
      updateUserRole
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
