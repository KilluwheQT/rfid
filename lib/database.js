import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  addDoc,
  query, 
  where,
  orderBy,
  limit 
} from 'firebase/firestore';
import { db } from './firebase.js';

// Collection names
const RFID_USERS_COLLECTION = 'rfid_users';
const TRANSACTIONS_COLLECTION = 'transactions';
const RIDES_COLLECTION = 'rides';

/**
 * Initialize the database with sample data
 * This function sets up the initial data structure similar to your SQL schema
 */
export async function initializeDatabase() {
  try {
    console.log('Database initialization completed - no sample data added');
    return { success: true, message: 'Database ready for use' };
  } catch (error) {
    console.error('Error initializing database:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Set up admin role for existing Firebase user
 */
export async function setupAdminUser(email = 'killuwhe21@gmail.com') {
  try {
    // This function sets up admin role for an existing Firebase user
    // The user must already exist in Firebase Authentication
    
    // Import Firebase Auth functions
    const { getAuth } = await import('firebase/auth');
    const { getUserByEmail } = await import('firebase-admin/auth');
    
    // Note: This requires Firebase Admin SDK for production
    // For now, we'll create a user document in Firestore
    
    const adminUserData = {
      email: email,
      role: 'admin',
      displayName: 'Administrator',
      username: 'admin',
      createdAt: new Date(),
      isActive: true
    };

    // Store admin user data in Firestore using email as document ID
    const emailDocId = email.replace(/[.#$\[\]]/g, '_');
    await setDoc(doc(db, 'users', emailDocId), adminUserData);
    
    console.log(`Admin role set up for ${email}`);
    return { success: true, message: `Admin role configured for ${email}` };
  } catch (error) {
    console.error('Error setting up admin user:', error);
    return { success: false, error: error.message };
  }
}


/**
 * Get all RFID users (equivalent to SELECT * FROM rfid_users)
 */
export async function getAllRfidUsers() {
  try {
    const querySnapshot = await getDocs(collection(db, RFID_USERS_COLLECTION));
    const users = [];
    
    querySnapshot.forEach((doc) => {
      users.push({
        tag_id: doc.id,
        ...doc.data()
      });
    });

    return { success: true, data: users };
  } catch (error) {
    console.error('Error getting all users:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get a specific RFID user by tag_id
 */
export async function getRfidUserByTag(tagId) {
  try {
    // Ensure tagId is a string
    const tagIdString = String(tagId).trim();
    if (!tagIdString) {
      return { success: false, error: 'Invalid tag ID' };
    }
    
    const docRef = doc(db, RFID_USERS_COLLECTION, tagIdString);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        success: true,
        data: {
          tag_id: docSnap.id,
          ...docSnap.data()
        }
      };
    } else {
      return { success: false, error: 'User not found' };
    }
  } catch (error) {
    console.error('Error getting user by tag:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Add a new RFID user
 */
export async function addRfidUser(tagId, name, credits = 0) {
  try {
    const tagIdString = String(tagId).trim();
    const nameString = String(name).trim();
    const creditsNumber = Number(credits) || 0;
    
    if (!tagIdString || !nameString) {
      return { success: false, error: 'Tag ID and name are required' };
    }
    
    await setDoc(doc(db, RFID_USERS_COLLECTION, tagIdString), {
      name: nameString,
      credits: creditsNumber,
      created_at: new Date(),
      updated_at: new Date()
    });

    return { success: true, message: 'User added successfully' };
  } catch (error) {
    console.error('Error adding user:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update RFID user credits
 */
export async function updateUserCredits(tagId, newCredits) {
  try {
    const tagIdString = String(tagId).trim();
    const creditsNumber = Number(newCredits);
    
    if (!tagIdString || isNaN(creditsNumber)) {
      return { success: false, error: 'Invalid tag ID or credits amount' };
    }
    
    const docRef = doc(db, RFID_USERS_COLLECTION, tagIdString);
    await updateDoc(docRef, {
      credits: creditsNumber,
      updated_at: new Date()
    });

    return { success: true, message: 'Credits updated successfully' };
  } catch (error) {
    console.error('Error updating credits:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Add credits to a user's account
 */
export async function addCreditsToUser(tagId, creditsToAdd) {
  try {
    const creditsNumber = Number(creditsToAdd);
    if (isNaN(creditsNumber) || creditsNumber <= 0) {
      return { success: false, error: 'Invalid credits amount' };
    }
    
    const userResult = await getRfidUserByTag(tagId);
    if (!userResult.success) {
      return userResult;
    }

    const currentCredits = userResult.data.credits || 0;
    const newCredits = currentCredits + creditsNumber;

    return await updateUserCredits(tagId, newCredits);
  } catch (error) {
    console.error('Error adding credits:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Deduct credits from a user's account
 */
export async function deductCreditsFromUser(tagId, creditsToDeduct) {
  try {
    const creditsNumber = Number(creditsToDeduct);
    if (isNaN(creditsNumber) || creditsNumber <= 0) {
      return { success: false, error: 'Invalid credits amount' };
    }
    
    const userResult = await getRfidUserByTag(tagId);
    if (!userResult.success) {
      return userResult;
    }

    const currentCredits = userResult.data.credits || 0;
    if (currentCredits < creditsNumber) {
      return { success: false, error: 'Insufficient credits' };
    }

    const newCredits = currentCredits - creditsNumber;
    return await updateUserCredits(tagId, newCredits);
  } catch (error) {
    console.error('Error deducting credits:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete an RFID user
 */
export async function deleteRfidUser(tagId) {
  try {
    const tagIdString = String(tagId).trim();
    if (!tagIdString) {
      return { success: false, error: 'Invalid tag ID' };
    }
    
    await deleteDoc(doc(db, RFID_USERS_COLLECTION, tagIdString));
    return { success: true, message: 'User deleted successfully' };
  } catch (error) {
    console.error('Error deleting user:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Search users by name
 */
export async function searchUsersByName(searchTerm) {
  try {
    const searchString = String(searchTerm).trim().toLowerCase();
    if (!searchString) {
      return { success: false, error: 'Search term is required' };
    }
    
    const querySnapshot = await getDocs(collection(db, RFID_USERS_COLLECTION));
    const users = [];
    
    querySnapshot.forEach((doc) => {
      const userData = doc.data();
      if (userData.name.toLowerCase().includes(searchString)) {
        users.push({
          tag_id: doc.id,
          ...userData
        });
      }
    });

    return { success: true, data: users };
  } catch (error) {
    console.error('Error searching users:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Add a transaction record to Firebase
 */
export async function addTransaction(transactionData) {
  try {
    const transaction = {
      cardId: String(transactionData.cardId).trim(),
      type: String(transactionData.type).trim(),
      amount: Number(transactionData.amount),
      timestamp: new Date(),
      operator: String(transactionData.operator || 'system').trim(),
      ...transactionData
    };

    const docRef = await addDoc(collection(db, TRANSACTIONS_COLLECTION), transaction);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding transaction:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get recent transactions from Firebase
 */
export async function getRecentTransactions(limitCount = 50) {
  try {
    const q = query(
      collection(db, TRANSACTIONS_COLLECTION),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const transactions = [];
    
    querySnapshot.forEach((doc) => {
      transactions.push({
        id: doc.id,
        ...doc.data()
      });
    });

    return { success: true, data: transactions };
  } catch (error) {
    console.error('Error getting transactions:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get transactions for a specific card
 */
export async function getCardTransactions(cardId) {
  try {
    const cardIdString = String(cardId).trim();
    if (!cardIdString) {
      return { success: false, error: 'Invalid card ID' };
    }

    const q = query(
      collection(db, TRANSACTIONS_COLLECTION),
      where('cardId', '==', cardIdString),
      orderBy('timestamp', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const transactions = [];
    
    querySnapshot.forEach((doc) => {
      transactions.push({
        id: doc.id,
        ...doc.data()
      });
    });

    return { success: true, data: transactions };
  } catch (error) {
    console.error('Error getting card transactions:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Initialize rides collection with default rides
 */
export async function initializeRides() {
  try {
    const defaultRides = [
      { id: 'dragon_coaster', name: 'Dragon Coaster', price: 20, isActive: true },
      { id: 'magic_carousel', name: 'Magic Carousel', price: 15, isActive: true },
      { id: 'thunder_mountain', name: 'Thunder Mountain', price: 25, isActive: true },
      { id: 'fairy_wheel', name: 'Fairy Wheel', price: 12, isActive: true },
      { id: 'space_adventure', name: 'Space Adventure', price: 30, isActive: true },
      { id: 'pirate_ship', name: 'Pirate Ship', price: 18, isActive: true }
    ];

    for (const ride of defaultRides) {
      await setDoc(doc(db, RIDES_COLLECTION, ride.id), {
        name: ride.name,
        price: ride.price,
        isActive: ride.isActive,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    return { success: true, message: 'Rides initialized successfully' };
  } catch (error) {
    console.error('Error initializing rides:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all rides
 */
export async function getAllRides() {
  try {
    const querySnapshot = await getDocs(collection(db, RIDES_COLLECTION));
    const rides = [];
    
    querySnapshot.forEach((doc) => {
      rides.push({
        id: doc.id,
        ...doc.data()
      });
    });

    return { success: true, data: rides };
  } catch (error) {
    console.error('Error getting rides:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update ride price
 */
export async function updateRidePrice(rideId, newPrice) {
  try {
    const rideRef = doc(db, RIDES_COLLECTION, rideId);
    await updateDoc(rideRef, {
      price: Number(newPrice),
      updatedAt: new Date()
    });

    return { success: true, message: 'Ride price updated successfully' };
  } catch (error) {
    console.error('Error updating ride price:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get ride by ID
 */
export async function getRideById(rideId) {
  try {
    const rideDoc = await getDoc(doc(db, RIDES_COLLECTION, rideId));
    
    if (!rideDoc.exists()) {
      return { success: false, error: 'Ride not found' };
    }

    return { 
      success: true, 
      data: {
        id: rideDoc.id,
        ...rideDoc.data()
      }
    };
  } catch (error) {
    console.error('Error getting ride:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Add a new ride
 */
export async function addRide(rideName, ridePrice) {
  try {
    const rideId = rideName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    
    // Check if ride already exists
    const existingRide = await getDoc(doc(db, RIDES_COLLECTION, rideId));
    if (existingRide.exists()) {
      return { success: false, error: 'A ride with this name already exists' };
    }

    const rideData = {
      name: rideName.trim(),
      price: Number(ridePrice),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await setDoc(doc(db, RIDES_COLLECTION, rideId), rideData);

    return { 
      success: true, 
      message: 'Ride added successfully',
      data: {
        id: rideId,
        ...rideData
      }
    };
  } catch (error) {
    console.error('Error adding ride:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Toggle ride active status
 */
export async function toggleRideStatus(rideId) {
  try {
    const rideDoc = await getDoc(doc(db, RIDES_COLLECTION, rideId));
    
    if (!rideDoc.exists()) {
      return { success: false, error: 'Ride not found' };
    }

    const currentStatus = rideDoc.data().isActive;
    await updateDoc(doc(db, RIDES_COLLECTION, rideId), {
      isActive: !currentStatus,
      updatedAt: new Date()
    });

    return { 
      success: true, 
      message: `Ride ${!currentStatus ? 'activated' : 'deactivated'} successfully`
    };
  } catch (error) {
    console.error('Error toggling ride status:', error);
    return { success: false, error: error.message };
  }
}
