'use client';

import { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { 
  getRfidUserByTag, 
  addRfidUser, 
  updateUserCredits,
  addCreditsToUser,
  deductCreditsFromUser,
  getAllRfidUsers,
  addTransaction,
  getRecentTransactions
} from '@/lib/database';
import Sidebar from '@/components/layout/Sidebar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Tabs from '@/components/ui/Tabs';
import Table, { TableHead, TableBody, TableRow, TableHeader, TableCell } from '@/components/ui/Table';
import RfidScanner from '@/components/RfidScanner';

export default function CashierDashboard() {
  const [currentUser, setCurrentUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [activeTab, setActiveTab] = useState('lookup');
  const [cardLookup, setCardLookup] = useState('');
  const [cardData, setCardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [newCard, setNewCard] = useState({
    cardId: '',
    initialCredit: 0,
    guestName: ''
  });

  const [scannedRfid, setScannedRfid] = useState('');
  const [isNewCard, setIsNewCard] = useState(false);
  
  // Get current operator name
  const getOperatorName = () => {
    // Special handling for killuwhe21@gmail.com admin
    if (currentUser?.email === 'killuwhe21@gmail.com') {
      return 'admin';
    }
    if (userData?.username) {
      return userData.username;
    }
    if (userData?.displayName) {
      return userData.displayName;
    }
    if (currentUser?.email) {
      // Extract username from email (remove @fantasyland.local)
      return currentUser.email.replace('@fantasyland.local', '');
    }
    return 'Unknown Cashier';
  };

  const [creditForm, setCreditForm] = useState({
    amount: '',
    type: 'add' // 'add' or 'refund'
  });

  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        // Fetch user data from Firestore
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      } else {
        setUserData(null);
      }
    });

    fetchRecentTransactions();
    
    return () => unsubscribe();
  }, []);

  const fetchRecentTransactions = async () => {
    try {
      const result = await getRecentTransactions(20);
      if (result.success) {
        // Convert Firestore timestamps to JavaScript Date objects
        const processedTransactions = result.data.map(transaction => ({
          ...transaction,
          timestamp: transaction.timestamp?.toDate ? transaction.timestamp.toDate() : new Date(transaction.timestamp)
        }));
        setTransactions(processedTransactions);
      } else {
        console.error('Failed to fetch transactions:', result.error);
        setTransactions([]);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
      setTransactions([]);
    }
  };

  const lookupCard = async (rfidToLookup = null) => {
    const rfidId = rfidToLookup || cardLookup.trim();
    if (!rfidId) return;
    
    setLoading(true);
    try {
      const result = await getRfidUserByTag(rfidId);
      if (result.success) {
        const userData = result.data;
        setCardData({
          cardId: userData.tag_id,
          balance: userData.credits,
          guestName: userData.name,
          isActive: true,
          createdAt: userData.created_at?.toDate() || new Date(),
          lastUsed: userData.updated_at?.toDate() || new Date(),
          totalSpent: 0, // Can be calculated from transaction history
          rideHistory: [] // Can be populated from ride transactions
        });
        setIsNewCard(false);
      } else {
        // Card not found - prepare for new card creation
        setCardData(null);
        setIsNewCard(true);
        setNewCard({ ...newCard, cardId: rfidId });
        if (rfidToLookup) {
          setActiveTab('issue'); // Switch to issue tab for new cards
        }
      }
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
      let result;
      
      if (creditForm.type === 'add') {
        result = await addCreditsToUser(cardData.cardId, amount);
      } else {
        result = await deductCreditsFromUser(cardData.cardId, amount);
      }

      if (result.success) {
        // Refresh card data
        await lookupCard(cardData.cardId);
        
        // Add transaction record to Firebase
        const transactionData = {
          cardId: cardData.cardId,
          type: creditForm.type === 'add' ? 'Credit Added' : 'Refund',
          amount: creditForm.type === 'add' ? amount : -amount,
          operator: getOperatorName()
        };

        await addTransaction(transactionData);
        
        // Refresh transactions from database
        await fetchRecentTransactions();
        
        setCreditForm({ amount: '', type: 'add' });
        
        alert(`Successfully ${creditForm.type === 'add' ? 'added' : 'refunded'} ₱${amount}`);
      } else {
        alert(`Error: ${result.error}`);
      }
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
      const result = await addRfidUser(
        newCard.cardId, 
        newCard.guestName, 
        parseFloat(newCard.initialCredit) || 0
      );

      if (result.success) {
        // Add transaction record to Firebase
        const transactionData = {
          cardId: newCard.cardId,
          type: 'New Card',
          amount: parseFloat(newCard.initialCredit) || 0,
          operator: getOperatorName()
        };

        await addTransaction(transactionData);
        
        // Refresh transactions from database
        await fetchRecentTransactions();
        
        setNewCard({ cardId: '', initialCredit: 0, guestName: '' });
        setIsNewCard(false);
        
        // Automatically lookup the newly created card
        await lookupCard(newCard.cardId);
        setActiveTab('lookup');
        
        alert(`New card ${newCard.cardId} issued successfully!`);
      } else {
        alert(`Error creating card: ${result.error}`);
      }
    } catch (error) {
      console.error('Error issuing new card:', error);
      alert('Error issuing new card');
    } finally {
      setLoading(false);
    }
  };

  const generateCardId = () => {
    const randomId = `${Date.now().toString().slice(-10)}`;
    setNewCard({ ...newCard, cardId: randomId });
  };

  const handleRfidScanned = async (rfidData) => {
    setScannedRfid(rfidData);
    setCardLookup(rfidData);
    await lookupCard(rfidData);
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
              {/* RFID Scanner */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <RfidScanner 
                  onRfidScanned={handleRfidScanned}
                  isActive={true}
                  className="h-fit"
                />
                
                <Card className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Scan Status</h3>
                  
                  {scannedRfid && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-800">
                        <strong>Last Scanned:</strong> {scannedRfid}
                      </p>
                    </div>
                  )}
                  
                  {isNewCard && (
                    <div className="mb-4 p-3 bg-yellow-50 rounded-lg">
                      <p className="text-sm text-yellow-800">
                        <strong>New Card Detected!</strong> Card {scannedRfid} not found in database.
                      </p>
                      <Button 
                        size="sm" 
                        className="mt-2"
                        onClick={() => setActiveTab('issue')}
                      >
                        Create New Card
                      </Button>
                    </div>
                  )}
                  
                  {!scannedRfid && !isNewCard && (
                    <div className="p-4 text-center text-gray-500">
                      <p>Scan an RFID card to get started</p>
                    </div>
                  )}
                </Card>
              </div>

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
                        <span className="font-bold text-green-600">₱{cardData.balance}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Spent:</span>
                        <span className="font-medium">₱{cardData.totalSpent}</span>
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
                        label="Amount (₱)"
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
                        <span className="font-medium text-red-600">-₱{ride.cost}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* Issue New Card Tab */}
          {activeTab === 'issue' && (
            <div className="space-y-6">
              {/* RFID Scanner for New Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <RfidScanner 
                  onRfidScanned={handleRfidScanned}
                  isActive={true}
                  className="h-fit"
                />
                
                <Card className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Scan or Enter Card Details</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Scan an RFID card or manually enter card details below.
                  </p>
                  
                  {scannedRfid && (
                    <div className="mb-4 p-3 bg-green-50 rounded-lg">
                      <p className="text-sm text-green-800">
                        <strong>Scanned Card:</strong> {scannedRfid}
                      </p>
                    </div>
                  )}
                </Card>
              </div>
              
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Issue New RFID Card</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        label="Card ID"
                        placeholder="Scan card or enter manually"
                        value={newCard.cardId}
                        onChange={(e) => setNewCard({ ...newCard, cardId: e.target.value })}
                        className="flex-1"
                        disabled={scannedRfid && newCard.cardId === scannedRfid}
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
                      placeholder="Enter guest name"
                      value={newCard.guestName}
                      onChange={(e) => setNewCard({ ...newCard, guestName: e.target.value })}
                    />
                    
                    <Input
                      label="Initial Credit (₱)"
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
                        <p className="font-mono text-sm font-medium">{newCard.cardId || 'Scan or Enter Card ID'}</p>
                        <p className="text-sm text-gray-700 mt-2">{newCard.guestName || 'Guest Name'}</p>
                        <p className="text-lg font-bold text-green-600 mt-2">
                          ₱{newCard.initialCredit || '0.00'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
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
                          {transaction.amount > 0 ? '+' : ''}₱{Math.abs(transaction.amount)}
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
