import { NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase.js';

export async function GET(request, { params }) {
  try {
    const { uid } = params;

    if (!uid) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Get user document from Firestore
    const userDoc = await getDoc(doc(db, 'users', uid));

    if (!userDoc.exists()) {
      return NextResponse.json({ 
        success: false, 
        error: 'User not found' 
      }, { status: 404 });
    }

    const userData = userDoc.data();

    return NextResponse.json({
      success: true,
      data: {
        uid: userDoc.id,
        username: userData.username,
        displayName: userData.displayName,
        role: userData.role,
        assignedRide: userData.assignedRide,
        isActive: userData.isActive,
        createdAt: userData.createdAt?.toDate?.() || userData.createdAt,
        ...userData
      }
    });

  } catch (error) {
    console.error('Error getting user:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
