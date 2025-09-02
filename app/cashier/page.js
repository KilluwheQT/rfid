'use client';

import { useState, useEffect } from 'react';
import { collection, addDoc, doc, updateDoc, getDoc, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Sidebar from '@/components/layout/Sidebar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Tabs from '@/components/ui/Tabs';
import Table, { TableHead, TableBody, TableRow, TableHeader, TableCell } from '@/components/ui/Table';

export default function CashierDashboard() {
  const [activeTab, setActiveTab] = useState('lookup');
  const [cardLookup, setCardLookup] = useState('');
  const [cardData, setCardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [newCard, setNewCard] = useState({
    cardId: '',
    initialCredit: 0,
    guestName: '',
    guestEmail: ''
  });

  const [creditForm, setCreditForm] = useState({
    amount: '',
    type: 'add' // 'add' or 'refund'
  });

  useEffect(() => {
    fetchRecentTransactions();
  }, []);

  const fetchRecentTransactions = async () => {
    try {
      // Mock data for recent transactions
      const mockTransactions = [
        { id: 'TXN001', cardId: 'RFID-001', type: 'Credit Added', amount: 50, timestamp: new Date(), operator: 'cashier@fantasyland.com' },
        { id: 'TXN002', cardId: 'RFID-002', type: 'Refund', amount: -25, timestamp: new Date(), operator: 'cashier@fantasyland.com' },
        { id: 'TXN003', cardId: 'RFID-003', type: 'Credit Added', amount: 30, timestamp: new Date(), operator: 'cashier@fantasyland.com' },
        { id: 'TXN004', cardId: 'RFID-004', type: 'New Card', amount: 100, timestamp: new Date(), operator: 'cashier@fantasyland.com' },
        { id: 'TXN005', cardId: 'RFID-005', type: 'Credit Added', amount: 75, timestamp: new Date(), operator: 'cashier@fantasyland.com' }
      ];
      setTransactions(mockTransactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  const lookupCard = async () => {
    if (!cardLookup.trim()) return;
    
    setLoading(true);
    try {
      // Mock card data lookup
      const mockCardData = {
        cardId: cardLookup,
        balance: Math.floor(Math.random() * 200) + 50,
        guestName: 'John Doe',
        guestEmail: 'john.doe@email.com',
        isActive: true,
        createdAt: new Date('2024-01-15'),
        lastUsed: new Date(),
        totalSpent: Math.floor(Math.random() * 500) + 100,
        rideHistory: [
          { ride: 'Dragon Coaster', cost: 20, timestamp: new Date() },
          { ride: 'Magic Carousel', cost: 15, timestamp: new Date() },
          { ride: 'Thunder Mountain', cost: 30, timestamp: new Date() }
        ]
      };
      setCardData(mockCardData);
    } catch (error) {
      console.error('Error looking up card:', error);
      setCardData(null);
    } finally {
      setLoading(false);
    }
  };

  const addCredit = async () => {
    if (!cardData || !creditForm.amount) return;
    
    setLoading(true);
    try {
      const amount = parseFloat(creditForm.amount);
      const newBalance = creditForm.type === 'add' 
        ? cardData.balance + amount 
        : cardData.balance - amount;

      // Update card data
      setCardData({
        ...cardData,
        balance: newBalance
      });

      // Add transaction record
      const newTransaction = {
        id: `TXN${Date.now()}`,
        cardId: cardData.cardId,
        type: creditForm.type === 'add' ? 'Credit Added' : 'Refund',
        amount: creditForm.type === 'add' ? amount : -amount,
        timestamp: new Date(),
        operator: 'cashier@fantasyland.com'
      };

      setTransactions([newTransaction, ...transactions]);
      setCreditForm({ amount: '', type: 'add' });
      
      alert(`Successfully ${creditForm.type === 'add' ? 'added' : 'refunded'} $${amount}`);
    } catch (error) {
      console.error('Error updating credit:', error);
      alert('Error updating credit');
    } finally {
      setLoading(false);
    }
  };

  const issueNewCard = async () => {
    if (!newCard.cardId || !newCard.guestName) {
      alert('Please fill in required fields');
      return;
    }

    setLoading(true);
    try {
      // Create new card record
      const cardRecord = {
        cardId: newCard.cardId,
        balance: parseFloat(newCard.initialCredit) || 0,
        guestName: newCard.guestName,
        guestEmail: newCard.guestEmail,
        isActive: true,
        createdAt: new Date(),
        totalSpent: 0
      };

      // Add transaction record
      const newTransaction = {
        id: `TXN${Date.now()}`,
        cardId: newCard.cardId,
        type: 'New Card',
        amount: parseFloat(newCard.initialCredit) || 0,
        timestamp: new Date(),
        operator: 'cashier@fantasyland.com'
      };

      setTransactions([newTransaction, ...transactions]);
      setNewCard({ cardId: '', initialCredit: 0, guestName: '', guestEmail: '' });
      
      alert(`New card ${newCard.cardId} issued successfully!`);
    } catch (error) {
      console.error('Error issuing new card:', error);
      alert('Error issuing new card');
    } finally {
      setLoading(false);
    }
  };

  const generateCardId = () => {
    const randomId = `RFID-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    setNewCard({ ...newCard, cardId: randomId });
  };

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        <div className="p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Cashier Dashboard</h1>
            <p className="text-gray-600 mt-2">RFID card management and transactions</p>
          </div>

          {/* Tab Navigation */}
          <Tabs
            tabs={[
              { id: 'lookup', label: 'Card Lookup' },
              { id: 'issue', label: 'Issue New Card' },
              { id: 'transactions', label: 'Transactions' }
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            className="mb-8"
          />

          {/* Card Lookup Tab */}
          {activeTab === 'lookup' && (
            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">RFID Card Lookup</h3>
                <div className="flex gap-4 mb-4">
                  <Input
                    placeholder="Enter RFID Card ID (e.g., RFID-001)"
                    value={cardLookup}
                    onChange={(e) => setCardLookup(e.target.value)}
                    className="flex-1"
                  />
                  <Button onClick={lookupCard} loading={loading}>
                    Lookup Card
                  </Button>
                </div>
                
                {/* Quick lookup buttons */}
                <div className="flex gap-2 flex-wrap">
                  <p className="text-sm text-gray-600 w-full mb-2">Quick lookup:</p>
                  {['RFID-001', 'RFID-002', 'RFID-003', 'RFID-004'].map((id) => (
                    <button
                      key={id}
                      onClick={() => setCardLookup(id)}
                      className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </Card>

              {/* Card Details */}
              {cardData && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                        <span className="text-gray-600">Email:</span>
                        <span className="font-medium">{cardData.guestEmail}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Current Balance:</span>
                        <span className="font-bold text-green-600">${cardData.balance}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Spent:</span>
                        <span className="font-medium">${cardData.totalSpent}</span>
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
                    </div>
                  </Card>

                  <Card className="p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Manage Credits</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Transaction Type
                        </label>
                        <select
                          value={creditForm.type}
                          onChange={(e) => setCreditForm({ ...creditForm, type: e.target.value })}
                          className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
                        >
                          <option value="add">Add Credit</option>
                          <option value="refund">Process Refund</option>
                        </select>
                      </div>
                      
                      <Input
                        label="Amount ($)"
                        type="number"
                        placeholder="0.00"
                        value={creditForm.amount}
                        onChange={(e) => setCreditForm({ ...creditForm, amount: e.target.value })}
                      />
                      
                      <Button 
                        onClick={addCredit} 
                        loading={loading}
                        className="w-full"
                        variant={creditForm.type === 'add' ? 'primary' : 'danger'}
                      >
                        {creditForm.type === 'add' ? 'Add Credit' : 'Process Refund'}
                      </Button>
                    </div>
                  </Card>
                </div>
              )}

              {/* Recent Ride History */}
              {cardData && cardData.rideHistory && (
                <Card className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Ride History</h3>
                  <div className="space-y-3">
                    {cardData.rideHistory.map((ride, index) => (
                      <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">{ride.ride}</p>
                          <p className="text-sm text-gray-600">{ride.timestamp.toLocaleString()}</p>
                        </div>
                        <span className="font-medium text-red-600">-${ride.cost}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* Issue New Card Tab */}
          {activeTab === 'issue' && (
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Issue New RFID Card</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      label="Card ID"
                      placeholder="RFID-XXXXXX"
                      value={newCard.cardId}
                      onChange={(e) => setNewCard({ ...newCard, cardId: e.target.value })}
                      className="flex-1"
                    />
                    <Button 
                      onClick={generateCardId}
                      variant="outline"
                      className="mt-6"
                    >
                      Generate
                    </Button>
                  </div>
                  
                  <Input
                    label="Guest Name *"
                    placeholder="John Doe"
                    value={newCard.guestName}
                    onChange={(e) => setNewCard({ ...newCard, guestName: e.target.value })}
                  />
                  
                  <Input
                    label="Guest Email"
                    type="email"
                    placeholder="john.doe@email.com"
                    value={newCard.guestEmail}
                    onChange={(e) => setNewCard({ ...newCard, guestEmail: e.target.value })}
                  />
                  
                  <Input
                    label="Initial Credit ($)"
                    type="number"
                    placeholder="0.00"
                    value={newCard.initialCredit}
                    onChange={(e) => setNewCard({ ...newCard, initialCredit: e.target.value })}
                  />
                  
                  <Button 
                    onClick={issueNewCard} 
                    loading={loading}
                    className="w-full"
                    disabled={!newCard.cardId || !newCard.guestName}
                  >
                    Issue New Card
                  </Button>
                </div>
                
                <div className="bg-gradient-to-br from-primary-50 to-secondary-50 p-6 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3">Card Preview</h4>
                  <div className="bg-white p-4 rounded-lg shadow-sm border">
                    <div className="text-center">
                      <h5 className="text-lg font-bold bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
                        FantasyLand
                      </h5>
                      <p className="text-xs text-gray-600 mb-3">RFID Card</p>
                      <p className="font-mono text-sm font-medium">{newCard.cardId || 'RFID-XXXXXX'}</p>
                      <p className="text-sm text-gray-700 mt-2">{newCard.guestName || 'Guest Name'}</p>
                      <p className="text-lg font-bold text-green-600 mt-2">
                        ${newCard.initialCredit || '0.00'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Transactions Tab */}
          {activeTab === 'transactions' && (
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Transactions</h3>
                <Button variant="outline" size="sm">
                  Export CSV
                </Button>
              </div>
              
              <div className="overflow-x-auto">
                <Table striped hover>
                  <TableHead>
                    <TableRow>
                      <TableHeader>Transaction ID</TableHeader>
                      <TableHeader>Card ID</TableHeader>
                      <TableHeader>Type</TableHeader>
                      <TableHeader>Amount</TableHeader>
                      <TableHeader>Time</TableHeader>
                      <TableHeader>Operator</TableHeader>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {transactions.map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell className="font-mono text-sm">{transaction.id}</TableCell>
                        <TableCell className="font-medium">{transaction.cardId}</TableCell>
                        <TableCell>{transaction.type}</TableCell>
                        <TableCell className={`font-medium ${transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.amount > 0 ? '+' : ''}${Math.abs(transaction.amount)}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {transaction.timestamp.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">{transaction.operator}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
