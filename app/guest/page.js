'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

export default function GuestDashboard() {
  const [cardId, setCardId] = useState('');
  const [cardData, setCardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);

  const lookupCard = async () => {
    if (!cardId.trim()) return;
    
    setLoading(true);
    try {
      // Mock card data lookup
      const mockCardData = {
        cardId: cardId,
        balance: Math.floor(Math.random() * 200) + 25,
        guestName: 'Guest User',
        guestEmail: 'guest@email.com',
        isActive: true,
        createdAt: new Date('2024-01-15'),
        lastUsed: new Date(),
        totalSpent: Math.floor(Math.random() * 300) + 50
      };

      // Mock transaction history
      const mockTransactions = [
        { id: 'TXN001', type: 'Ride', description: 'Dragon Coaster', amount: -20, timestamp: new Date(Date.now() - 3600000) },
        { id: 'TXN002', type: 'Credit', description: 'Top-up at Cashier', amount: 50, timestamp: new Date(Date.now() - 7200000) },
        { id: 'TXN003', type: 'Ride', description: 'Magic Carousel', amount: -15, timestamp: new Date(Date.now() - 10800000) },
        { id: 'TXN004', type: 'Food', description: 'Snack Purchase', amount: -12, timestamp: new Date(Date.now() - 14400000) },
        { id: 'TXN005', type: 'Ride', description: 'Thunder Mountain', amount: -30, timestamp: new Date(Date.now() - 18000000) }
      ];

      setCardData(mockCardData);
      setTransactions(mockTransactions);
    } catch (error) {
      console.error('Error looking up card:', error);
      setCardData(null);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  const quickLookup = (id) => {
    setCardId(id);
  };

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        <div className="p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Guest Portal</h1>
            <p className="text-gray-600 mt-2">Check your RFID card balance and transaction history</p>
          </div>

          {/* Card Lookup */}
          <Card className="p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Check Your RFID Card</h3>
            <div className="flex gap-4 mb-4">
              <Input
                placeholder="Enter your RFID Card ID (e.g., RFID-001)"
                value={cardId}
                onChange={(e) => setCardId(e.target.value)}
                className="flex-1"
                onKeyPress={(e) => e.key === 'Enter' && lookupCard()}
              />
              <Button onClick={lookupCard} loading={loading}>
                Check Balance
              </Button>
            </div>
            
            {/* Quick lookup buttons */}
            <div className="flex gap-2 flex-wrap">
              <p className="text-sm text-gray-600 w-full mb-2">Demo cards:</p>
              {['RFID-001', 'RFID-002', 'RFID-003', 'RFID-004'].map((id) => (
                <button
                  key={id}
                  onClick={() => quickLookup(id)}
                  className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                >
                  {id}
                </button>
              ))}
            </div>
          </Card>

          {/* Card Information */}
          {cardData && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
              {/* Balance Card */}
              <Card className="p-6 bg-gradient-to-br from-primary-50 to-secondary-50">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Current Balance</h3>
                  <p className="text-3xl font-bold text-primary-600">${cardData.balance}</p>
                  <p className="text-sm text-gray-600 mt-2">Available Credits</p>
                </div>
              </Card>

              {/* Card Info */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Card Information</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Card ID:</span>
                    <span className="font-medium">{cardData.cardId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Guest Name:</span>
                    <span className="font-medium">{cardData.guestName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span className={`font-medium ${cardData.isActive ? 'text-green-600' : 'text-red-600'}`}>
                      {cardData.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Created:</span>
                    <span className="font-medium">{cardData.createdAt.toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Last Used:</span>
                    <span className="font-medium">{cardData.lastUsed.toLocaleDateString()}</span>
                  </div>
                </div>
              </Card>

              {/* Spending Summary */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Spending Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Spent:</span>
                    <span className="font-medium text-red-600">${cardData.totalSpent}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Remaining:</span>
                    <span className="font-medium text-green-600">${cardData.balance}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Original Load:</span>
                    <span className="font-medium">${cardData.totalSpent + cardData.balance}</span>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2 rounded-full" 
                      style={{ width: `${(cardData.balance / (cardData.totalSpent + cardData.balance)) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    {Math.round((cardData.balance / (cardData.totalSpent + cardData.balance)) * 100)}% remaining
                  </p>
                </div>
              </Card>
            </div>
          )}

          {/* Transaction History */}
          {cardData && transactions.length > 0 && (
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Transaction History</h3>
              <div className="space-y-4">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        transaction.amount > 0 ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {transaction.type === 'Ride' && (
                          <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                          </svg>
                        )}
                        {transaction.type === 'Credit' && (
                          <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                        )}
                        {transaction.type === 'Food' && (
                          <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m0 0L17 13" />
                          </svg>
                        )}
                      </div>
                      <div className="ml-4">
                        <p className="font-medium text-gray-900">{transaction.description}</p>
                        <p className="text-sm text-gray-600">{transaction.type}</p>
                        <p className="text-xs text-gray-500">{transaction.timestamp.toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {transaction.amount > 0 ? '+' : ''}${Math.abs(transaction.amount)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Help Section */}
          <Card className="p-6 mt-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Need Help?</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="w-12 h-12 bg-blue-100 rounded-lg mx-auto mb-3 flex items-center justify-center">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
                <h4 className="font-medium text-gray-900 mb-1">Add Credits</h4>
                <p className="text-sm text-gray-600">Visit any cashier station to top up your card</p>
              </div>
              
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="w-12 h-12 bg-green-100 rounded-lg mx-auto mb-3 flex items-center justify-center">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h4 className="font-medium text-gray-900 mb-1">Lost Card?</h4>
                <p className="text-sm text-gray-600">Report lost cards at Guest Services</p>
              </div>
              
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="w-12 h-12 bg-purple-100 rounded-lg mx-auto mb-3 flex items-center justify-center">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h4 className="font-medium text-gray-900 mb-1">Refunds</h4>
                <p className="text-sm text-gray-600">Get refunds for unused credits at exit</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
