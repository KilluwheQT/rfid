import { NextResponse } from 'next/server';
import { doc, getDoc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase.js';

export async function POST(request) {
  try {
    const { cardId, rideId, rideCost, operatorId } = await request.json();

    if (!cardId || !rideId || !rideCost || !operatorId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get current card data from rfid_users collection
    const cardRef = doc(db, 'rfid_users', cardId);
    const cardDoc = await getDoc(cardRef);

    if (!cardDoc.exists()) {
      return NextResponse.json({ 
        success: false,
        approved: false,
        reason: 'Card not found',
        card: null
      }, { status: 404 });
    }

    const cardData = cardDoc.data();
    const currentBalance = cardData.credits || 0;

    // Check if sufficient funds
    if (currentBalance < rideCost) {
      // Log denied transaction
      await addDoc(collection(db, 'ride_logs'), {
        cardId,
        rideId,
        cost: rideCost,
        status: 'denied',
        reason: 'Insufficient credits',
        operatorId,
        timestamp: serverTimestamp()
      });

      return NextResponse.json({
        success: false,
        approved: false,
        reason: 'Insufficient credits',
        card: {
          ...cardData,
          tag_id: cardDoc.id,
          credits: currentBalance
        }
      });
    }

    // Deduct cost and update card
    const newBalance = currentBalance - rideCost;
    await updateDoc(cardRef, {
      credits: newBalance,
      updated_at: serverTimestamp()
    });

    // Log successful transaction
    await addDoc(collection(db, 'ride_logs'), {
      cardId,
      rideId,
      cost: rideCost,
      status: 'approved',
      reason: 'Access granted',
      operatorId,
      timestamp: serverTimestamp()
    });

    // Create transaction record
    await addDoc(collection(db, 'transactions'), {
      cardId,
      type: 'Ride',
      amount: -rideCost,
      previousBalance: currentBalance,
      newBalance,
      rideId,
      operatorId,
      timestamp: serverTimestamp()
    });

    return NextResponse.json({
      success: true,
      approved: true,
      reason: 'Access granted',
      card: {
        ...cardData,
        tag_id: cardDoc.id,
        credits: newBalance
      }
    });

  } catch (error) {
    console.error('Error processing ride scan:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
