import { NextResponse } from 'next/server';
import { doc, getDoc, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const cardId = searchParams.get('cardId');

    if (!cardId) {
      return NextResponse.json({ error: 'Card ID is required' }, { status: 400 });
    }

    // Get card data from Firestore
    const cardDoc = await getDoc(doc(db, 'rfid_cards', cardId));
    
    if (!cardDoc.exists()) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 });
    }

    const cardData = cardDoc.data();

    // Get recent transactions for this card
    const transactionsQuery = query(
      collection(db, 'transactions'),
      where('cardId', '==', cardId),
      orderBy('timestamp', 'desc'),
      limit(10)
    );
    
    const transactionsSnapshot = await getDocs(transactionsQuery);
    const transactions = transactionsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp.toDate()
    }));

    return NextResponse.json({
      card: {
        ...cardData,
        createdAt: cardData.createdAt.toDate(),
        lastUsed: cardData.lastUsed?.toDate()
      },
      transactions
    });

  } catch (error) {
    console.error('Error looking up card:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
