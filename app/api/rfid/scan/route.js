import { NextResponse } from 'next/server';
import { doc, getDoc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function POST(request) {
  try {
    const { cardId, rideId, rideCost, operatorId } = await request.json();

    if (!cardId || !rideId || !rideCost || !operatorId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get current card data
    const cardRef = doc(db, 'rfid_cards', cardId);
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
    const currentBalance = cardData.balance || 0;

    // Check if card is active
    if (!cardData.isActive) {
      return NextResponse.json({
        success: false,
        approved: false,
        reason: 'Card is inactive',
        card: cardData
      });
    }

    // Check if sufficient funds
    if (currentBalance < rideCost) {
      // Log denied transaction
      await addDoc(collection(db, 'ride_logs'), {
        cardId,
        rideId,
        cost: rideCost,
        status: 'denied',
        reason: 'Insufficient funds',
        operatorId,
        timestamp: serverTimestamp()
      });

      return NextResponse.json({
        success: false,
        approved: false,
        reason: 'Insufficient funds',
        card: {
          ...cardData,
          createdAt: cardData.createdAt.toDate(),
          lastUsed: cardData.lastUsed?.toDate()
        }
      });
    }

    // Deduct cost and update card
    const newBalance = currentBalance - rideCost;
    await updateDoc(cardRef, {
      balance: newBalance,
      lastUsed: serverTimestamp(),
      totalSpent: (cardData.totalSpent || 0) + rideCost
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
        balance: newBalance,
        totalSpent: (cardData.totalSpent || 0) + rideCost,
        createdAt: cardData.createdAt.toDate(),
        lastUsed: new Date()
      }
    });

  } catch (error) {
    console.error('Error processing ride scan:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
