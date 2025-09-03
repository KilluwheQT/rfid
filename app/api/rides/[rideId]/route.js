import { NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase.js';

export async function GET(request, { params }) {
  try {
    const { rideId } = params;

    if (!rideId) {
      return NextResponse.json({ error: 'Ride ID is required' }, { status: 400 });
    }

    // Get ride document from Firestore
    const rideDoc = await getDoc(doc(db, 'rides', rideId));

    if (!rideDoc.exists()) {
      return NextResponse.json({ 
        success: false, 
        error: 'Ride not found' 
      }, { status: 404 });
    }

    const rideData = rideDoc.data();

    return NextResponse.json({
      success: true,
      data: {
        id: rideDoc.id,
        name: rideData.name,
        price: rideData.price,
        isActive: rideData.isActive,
        createdAt: rideData.createdAt?.toDate?.() || rideData.createdAt,
        updatedAt: rideData.updatedAt?.toDate?.() || rideData.updatedAt,
        ...rideData
      }
    });

  } catch (error) {
    console.error('Error getting ride:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
