import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile 
} from 'firebase/auth';
import { doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from './firebase';

// User roles
export const USER_ROLES = {
  ADMIN: 'admin',
  CASHIER: 'cashier',
  OPERATOR: 'operator',
  GUEST: 'guest'
};

// Sign up with role using username
export const signUpWithRole = async (username, password, displayName, role) => {
  try {
    // Create a unique email from username for Firebase Auth
    const email = `${username}@fantasyland.local`;
    
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Update profile with display name
    await updateProfile(user, { displayName });
    
    // Store user data in Firestore
    await setDoc(doc(db, 'users', user.uid), {
      username,
      displayName,
      role,
      createdAt: new Date(),
      isActive: true
    });
    
    return { user, role };
  } catch (error) {
    throw error;
  }
};

// Sign in with username
export const signIn = async (username, password) => {
  try {
    // Convert username to email for Firebase Auth
    const email = `${username}@fantasyland.local`;
    
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Get user role from Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const userData = userDoc.data();
    
    if (!userData || !userData.isActive) {
      throw new Error('Account is inactive or not found');
    }
    
    return { user, role: userData.role, userData };
  } catch (error) {
    throw error;
  }
};

// Sign out
export const signOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
};

// Get user role
export const getUserRole = async (uid) => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    return userDoc.exists() ? userDoc.data().role : null;
  } catch (error) {
    console.error('Error getting user role:', error);
    return null;
  }
};

// Check if username is available
export const isUsernameAvailable = async (username) => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('username', '==', username));
    const querySnapshot = await getDocs(q);
    return querySnapshot.empty;
  } catch (error) {
    console.error('Error checking username availability:', error);
    return false;
  }
};

// Auth state observer
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      const role = await getUserRole(user.uid);
      callback({ user, role });
    } else {
      callback({ user: null, role: null });
    }
  });
};
