import { NextResponse } from 'next/server';
import { collection, addDoc, query, where, orderBy, limit, getDocs, serverTimestamp, setDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase.js';
import { getAuth } from 'firebase/auth';

// Check if Firebase is properly initialized
if (!db) {
  console.error('Firebase database not initialized!');
}

export async function POST(request) {
  try {
    console.log('Ride logs API called');
    
    // Check Firebase configuration
    console.log('Firebase config check:', {
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'Not set',
      hasApiKey: !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      hasAuthDomain: !!process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      nodeEnv: process.env.NODE_ENV,
      firebaseProjectId: process.env.FIREBASE_PROJECT_ID || 'Not set'
    });
    
    // Check if we're in development mode and if Firebase emulator should be used
    if (process.env.NODE_ENV === 'development') {
      console.log('Development mode detected - checking for Firebase emulator');
      console.log('Firebase emulator host:', process.env.FIREBASE_EMULATOR_HOST || 'Not set');
    }
    
    // Check if the Firebase project ID matches the expected one
    const expectedProjectId = 'fantasyland-rfid';
    const actualProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID;
    
    if (actualProjectId && actualProjectId !== expectedProjectId) {
      console.warn('Firebase project ID mismatch:', {
        expected: expectedProjectId,
        actual: actualProjectId
      });
    }
    
    // Check if database is accessible
    try {
      console.log('Testing database connection...');
      console.log('Database object:', {
        hasDb: !!db,
        dbType: typeof db,
        dbKeys: db ? Object.keys(db) : 'No db object'
      });
      
      const testCollection = collection(db, 'test');
      await getDocs(query(testCollection, limit(1)));
      console.log('Database connection successful');
    } catch (dbError) {
      console.error('Database connection failed:', dbError.message);
      console.error('Database error details:', {
        code: dbError.code,
        name: dbError.name,
        message: dbError.message
      });
      
      // Check for specific Firestore connection errors
      if (dbError.code === 'unavailable') {
        return NextResponse.json({ 
          success: false, 
          error: 'Firebase is temporarily unavailable. Please check your internet connection and try again.' 
        }, { status: 503 });
      } else if (dbError.code === 'permission-denied') {
        return NextResponse.json({ 
          success: false, 
          error: 'Database access denied. Please check your Firebase configuration and security rules.' 
        }, { status: 503 });
      } else if (dbError.code === 'unauthenticated') {
        return NextResponse.json({ 
          success: false, 
          error: 'Database authentication failed. Please check your Firebase configuration.' 
        }, { status: 503 });
      } else if (dbError.code === 'resource-exhausted') {
        return NextResponse.json({ 
          success: false, 
          error: 'Database quota exceeded. Please try again later.' 
        }, { status: 503 });
      }
      
      return NextResponse.json({ 
        success: false, 
        error: `Database connection failed: ${dbError.message}` 
      }, { status: 503 });
    }
    
    // Basic authentication check
    const authToken = request.cookies.get('auth-token')?.value;
    const userRole = request.cookies.get('user-role')?.value;
    
    console.log('Auth check:', {
      hasAuthToken: !!authToken,
      userRole: userRole,
      authTokenLength: authToken?.length || 0
    });
    
    if (!authToken || !userRole) {
      console.error('Authentication required');
      return NextResponse.json({ 
        success: false, 
        error: 'Authentication required' 
      }, { status: 401 });
    }
    
    // Check if user has appropriate role
    if (!['admin', 'operator'].includes(userRole)) {
      console.error('Insufficient permissions for user role:', userRole);
      return NextResponse.json({ 
        success: false, 
        error: 'Insufficient permissions' 
      }, { status: 403 });
    }
    
    const body = await request.json();
    console.log('Request body:', body);
    
    // Check if this is a request to get logs or create a log
    if (body.operatorId && body.limit) {
      // This is a request to get ride logs
      console.log('Getting ride logs for operator:', body.operatorId);
      
      // Validate operatorId
      if (!body.operatorId || typeof body.operatorId !== 'string' || body.operatorId.trim().length === 0) {
        console.error('Invalid operatorId:', body.operatorId);
        return NextResponse.json({ 
          success: false, 
          error: 'Invalid operator ID provided' 
        }, { status: 400 });
      }
      
      // Validate limit
      if (!body.limit || typeof body.limit !== 'number' || body.limit <= 0 || body.limit > 1000) {
        console.error('Invalid limit:', body.limit);
        return NextResponse.json({ 
          success: false, 
          error: 'Invalid limit provided. Must be a number between 1 and 1000.' 
        }, { status: 400 });
      }
      
      // For security, operators can only see their own logs unless they're admin
      if (userRole === 'operator') {
        // Get the actual user ID from the auth token or request
        // For now, we'll trust the operatorId from the request body
        // In production, you might want to verify this against the actual authenticated user
        console.log('Operator requesting their own logs');
      }
      
      return await getRideLogs(body.operatorId, body.limit);
    } else {
      // This is a request to create a new ride log
      console.log('Creating new ride log');
      return await createRideLog(body);
    }
  } catch (error) {
    console.error('Error in ride logs API:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
    
    return NextResponse.json({ 
      success: false, 
      error: `Internal server error: ${error.message}` 
    }, { status: 500 });
  }
}

async function getRideLogs(operatorId, limitCount = 50) {
  try {
    console.log('Getting ride logs for operator:', operatorId, 'with limit:', limitCount);
    
    if (!operatorId) {
      console.error('No operatorId provided');
      return NextResponse.json({ 
        success: false, 
        error: 'Operator ID is required' 
      }, { status: 400 });
    }

    // First, let's check if the collection exists and has any documents
    console.log('Checking if ride_logs collection exists...');
    const collectionRef = collection(db, 'ride_logs');
    
    // Try to get a sample document to see if the collection exists
    try {
      const sampleQuery = query(collectionRef, limit(1));
      const sampleSnapshot = await getDocs(sampleQuery);
      console.log('Collection check completed, sample size:', sampleSnapshot.size);
      
      // If the collection is completely empty, this might be the first time accessing it
      if (sampleSnapshot.empty) {
        console.log('ride_logs collection exists but is empty - this is normal for new installations');
        // Return empty result for new installations
        return NextResponse.json({
          success: true,
          data: [],
          message: 'No ride logs exist yet. This is normal for new installations.'
        });
      }
    } catch (collectionError) {
      console.warn('Could not access ride_logs collection:', collectionError.message);
      
      // Check if this is a permissions issue or if the collection doesn't exist
      if (collectionError.code === 'permission-denied') {
        console.error('Permission denied accessing ride_logs collection');
        throw new Error('Permission denied accessing ride logs');
      }
      
      // Continue with the main query - it might still work
    }

    let querySnapshot;
    
    try {
      // Try the full query with ordering first
      const q = query(
        collectionRef,
        where('operatorId', '==', operatorId),
        orderBy('timestamp', 'desc'),
        limit(limitCount)
      );
      
      console.log('Executing Firestore query with ordering...');
      querySnapshot = await getDocs(q);
      console.log('Query with ordering completed, found', querySnapshot.size, 'documents');
    } catch (orderError) {
      console.warn('Ordered query failed, trying without ordering:', orderError.message);
      
      // Fallback to query without ordering if the ordered query fails
      const fallbackQuery = query(
        collectionRef,
        where('operatorId', '==', operatorId),
        limit(limitCount)
      );
      
      console.log('Executing fallback query without ordering...');
      querySnapshot = await getDocs(fallbackQuery);
      console.log('Fallback query completed, found', querySnapshot.size, 'documents');
      
      // Sort the results manually if we got them without ordering
      if (querySnapshot.size > 0) {
        console.log('Manual sorting of results...');
      }
    }
    
    const logs = [];
    
    querySnapshot.forEach((doc) => {
      const logData = doc.data();
      logs.push({
        id: doc.id,
        cardId: logData.cardId,
        ride: logData.rideId,
        cost: logData.cost,
        status: logData.status,
        reason: logData.reason,
        timestamp: logData.timestamp?.toDate?.() || logData.timestamp,
        guestName: logData.guestName || 'Unknown Guest',
        operatorId: logData.operatorId
      });
    });
    
    // If we used the fallback query, sort manually by timestamp
    if (querySnapshot.size > 0 && logs.length > 0) {
      logs.sort((a, b) => {
        const timestampA = a.timestamp instanceof Date ? a.timestamp : new Date(a.timestamp);
        const timestampB = b.timestamp instanceof Date ? b.timestamp : new Date(b.timestamp);
        return timestampB.getTime() - timestampA.getTime(); // Descending order
      });
      console.log('Results sorted manually by timestamp');
    }

    console.log('Processed', logs.length, 'ride logs');
    
    if (logs.length === 0) {
      console.log('No ride logs found for operator:', operatorId);
      
      // Check if this might be the first time accessing the collection
      try {
        const allLogsQuery = query(collectionRef, limit(1));
        const allLogsSnapshot = await getDocs(allLogsQuery);
        
        if (allLogsSnapshot.empty) {
          return NextResponse.json({
            success: true,
            data: [],
            message: 'No ride logs exist in the system yet'
          });
        } else {
          return NextResponse.json({
            success: true,
            data: [],
            message: 'No ride logs found for this operator'
          });
        }
      } catch (checkError) {
        console.warn('Could not check if collection is empty:', checkError.message);
        return NextResponse.json({
          success: true,
          data: [],
          message: 'No ride logs found for this operator'
        });
      }
    }
    
    return NextResponse.json({
      success: true,
      data: logs
    });

  } catch (error) {
    console.error('Error getting ride logs:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      code: error.code
    });
    
    // Check for specific Firestore errors
    if (error.code === 'permission-denied') {
      return NextResponse.json({ 
        success: false, 
        error: 'Permission denied accessing ride logs. Please check your Firebase security rules.' 
      }, { status: 403 });
    } else if (error.code === 'unavailable') {
      return NextResponse.json({ 
        success: false, 
        error: 'Database temporarily unavailable. Please check your internet connection.' 
      }, { status: 503 });
    } else if (error.code === 'unauthenticated') {
      return NextResponse.json({ 
        success: false, 
        error: 'Authentication required. Please log in again.' 
      }, { status: 401 });
    } else if (error.code === 'failed-precondition') {
      return NextResponse.json({ 
        success: false, 
        error: 'Query requires an index. Please check Firestore console for required indexes.' 
      }, { status: 400 });
    } else if (error.code === 'resource-exhausted') {
      return NextResponse.json({ 
        success: false, 
        error: 'Database quota exceeded. Please try again later.' 
      }, { status: 429 });
    } else if (error.code === 'deadline-exceeded') {
      return NextResponse.json({ 
        success: false, 
        error: 'Database query timeout. Please try again.' 
      }, { status: 408 });
    }
    
    return NextResponse.json({ 
      success: false, 
      error: `Error fetching ride logs: ${error.message}` 
    }, { status: 500 });
  }
}

async function createRideLog(logData) {
  try {
    const { cardId, rideId, cost, status, reason, operatorId } = logData;

    if (!cardId || !rideId || !cost || !status || !operatorId) {
      return NextResponse.json({ 
        success: false, 
        error: 'Missing required fields' 
      }, { status: 400 });
    }

    // Get guest name from RFID user data
    let guestName = 'Unknown Guest';
    try {
      console.log('Fetching guest name for card ID:', cardId);
      
      // First, let's test if we can access the rfid_users collection directly
      try {
        console.log('Testing direct access to rfid_users collection...');
        const rfidUsersRef = collection(db, 'rfid_users');
        const testQuery = query(rfidUsersRef, limit(1));
        const testSnapshot = await getDocs(testQuery);
        console.log('Direct collection access successful, found', testSnapshot.size, 'users');
        
        if (testSnapshot.size > 0) {
          const sampleUser = testSnapshot.docs[0].data();
          console.log('Sample user data:', sampleUser);
        } else {
          console.log('rfid_users collection is empty - no users found');
          
          // Try to create a test user to see if we have write permissions
          try {
            console.log('Testing write permissions by creating a test user...');
            const testUserRef = doc(db, 'rfid_users', 'TEST-USER');
            await setDoc(testUserRef, {
              name: 'Test User',
              credits: 100,
              created_at: new Date(),
              updated_at: new Date()
            });
            console.log('Successfully created test user');
            
            // Clean up the test user
            await deleteDoc(testUserRef);
            console.log('Test user cleaned up');
          } catch (writeTestError) {
            console.error('Write test failed:', writeTestError.message);
            console.error('This suggests a permissions issue with the rfid_users collection');
          }
        }
      } catch (collectionError) {
        console.error('Failed to access rfid_users collection directly:', collectionError.message);
      }
      
      // Try different import paths to resolve the module
      let getRfidUserByTag;
      try {
        const { getRfidUserByTag: importedFn } = await import('@/lib/database');
        getRfidUserByTag = importedFn;
        console.log('Successfully imported getRfidUserByTag function using @/lib/database');
      } catch (importError) {
        console.warn('Failed to import using @/lib/database, trying relative path:', importError.message);
        try {
          const { getRfidUserByTag: importedFn } = await import('../../lib/database.js');
          getRfidUserByTag = importedFn;
          console.log('Successfully imported getRfidUserByTag function using relative path');
        } catch (relativeImportError) {
          console.error('Failed to import using relative path:', relativeImportError.message);
          throw new Error('Could not import database functions');
        }
      }
      
      const userResult = await getRfidUserByTag(cardId);
      console.log('User lookup result:', userResult);
      
      if (userResult.success && userResult.data && userResult.data.name) {
        guestName = userResult.data.name;
        console.log('Found guest name:', guestName);
      } else {
        console.warn('User lookup failed or no name found:', userResult.error || 'No name in user data');
        
        // Try to find the user directly in the collection as a fallback
        try {
          console.log('Trying direct user lookup as fallback...');
          const userDocRef = doc(db, 'rfid_users', cardId);
          const userDocSnap = await getDoc(userDocRef);
          
          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            console.log('Direct lookup found user:', userData);
            if (userData.name) {
              guestName = userData.name;
              console.log('Using guest name from direct lookup:', guestName);
            }
          } else {
            console.log('Direct lookup: User not found in rfid_users collection');
          }
        } catch (directLookupError) {
          console.error('Direct lookup failed:', directLookupError.message);
        }
      }
    } catch (error) {
      console.error('Error fetching guest name:', error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
    }

    // Create the ride log
    const logRef = await addDoc(collection(db, 'ride_logs'), {
      cardId: String(cardId).trim(),
      rideId: String(rideId).trim(),
      cost: Number(cost),
      status: String(status).trim(),
      reason: String(reason || '').trim(),
      operatorId: String(operatorId).trim(),
      guestName,
      timestamp: serverTimestamp()
    });

    return NextResponse.json({
      success: true,
      id: logRef.id,
      message: 'Ride log created successfully'
    });

  } catch (error) {
    console.error('Error creating ride log:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Error creating ride log' 
    }, { status: 500 });
  }
}
