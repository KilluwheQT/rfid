import { NextResponse } from 'next/server';
import { doc, getDoc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function POST(request) {
  try {
    const { cardId, amount, type, operatorId } = await request.json();

    if (!cardId || !amount || !type || !operatorId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get current card data
    const cardRef = doc(db, 'rfid_cards', cardId);
    const cardDoc = await getDoc(cardRef);

    if (!cardDoc.exists()) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 });
    }

    const cardData = cardDoc.data();
    const currentBalance = cardData.balance || 0;
    
    // Calculate new balance
    let newBalance;
    if (type === 'add') {
      newBalance = currentBalance + amount;
    } else if (type === 'refund') {
      newBalance = currentBalance - amount;
    } else {
      return NextResponse.json({ error: 'Invalid transaction type' }, { status: 400 });
    }

    // Update card balance
    await updateDoc(cardRef, {
      balance: newBalance,
      lastUsed: serverTimestamp()
    });

    // Create transaction record
    const transactionData = {
      cardId,
      type: type === 'add' ? 'Credit Added' : 'Refund',
      amount: type === 'add' ? amount : -amount,
      previousBalance: currentBalance,
      newBalance,
      operatorId,
      timestamp: serverTimestamp()
    };

    const transactionRef = await addDoc(collection(db, 'transactions'), transactionData);

    return NextResponse.json({
      success: true,
      transactionId: transactionRef.id,
      newBalance,
      message: `Successfully ${type === 'add' ? 'added' : 'refunded'} $${amount}`
    });

  } catch (error) {
    console.error('Error processing credit transaction:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
