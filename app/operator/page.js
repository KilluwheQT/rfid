'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/layout/Sidebar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Tabs from '@/components/ui/Tabs';
import Table, { TableHead, TableBody, TableRow, TableHeader, TableCell } from '@/components/ui/Table';
import { getRfidUserByTag, addTransaction, getCardTransactions } from '@/lib/database';
import { onAuthStateChange } from '@/lib/auth';

export default function OperatorDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('scan');
  const [scanInput, setScanInput] = useState('');
  const [selectedRide, setSelectedRide] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [rideHistory, setRideHistory] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [showAlert, setShowAlert] = useState(false);
  const [alertData, setAlertData] = useState(null);
  const [rideHistoryError, setRideHistoryError] = useState(null);
  const [rideHistoryLoading, setRideHistoryLoading] = useState(false);
  
  // Auto-scan functionality
  const [autoScanEnabled, setAutoScanEnabled] = useState(true);
  const [countdown, setCountdown] = useState(5);
  const [isCountdownActive, setIsCountdownActive] = useState(false);
  const countdownRef = useRef(null);
  const scanInputRef = useRef(null);

  useEffect(() => {
    // Check authentication and get user data
    const unsubscribe = onAuthStateChange((authData) => {
      if (!authData.user) {
        router.push('/login');
        return;
      }

      if (authData.role !== 'operator') {
        router.push('/unauthorized');
        return;
      }

      // Get user data including assigned ride
      const fetchUserData = async () => {
        try {
          const userDoc = await fetch(`/api/users/${authData.user.uid}`).then(res => res.json());
          if (userDoc.success) {
            setCurrentUser(userDoc.data);
            
            // Get assigned ride details
            if (userDoc.data.assignedRide) {
              const rideDoc = await fetch(`/api/rides/${userDoc.data.assignedRide}`).then(res => res.json());
              if (rideDoc.success) {
                setSelectedRide(rideDoc.data);
              }
            }
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      };

      fetchUserData();
    });

    return () => unsubscribe();
  }, [router]);

  // Countdown timer effect
  useEffect(() => {
    if (isCountdownActive && countdown > 0) {
      countdownRef.current = setTimeout(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (isCountdownActive && countdown === 0) {
      // Auto-close modal and reset
      handleAutoClose();
    }

    return () => {
      if (countdownRef.current) {
        clearTimeout(countdownRef.current);
      }
    };
  }, [isCountdownActive, countdown]);

  const handleAutoClose = () => {
    setShowAlert(false);
    setAlertData(null);
    setScanResult(null);
    setScanInput('');
    setIsCountdownActive(false);
    setCountdown(5);
    
    // Focus the input field for next scan
    setTimeout(() => {
      if (scanInputRef.current) {
        scanInputRef.current.focus();
      }
    }, 100);
  };

  const fetchRideHistory = useCallback(async () => {
    if (!currentUser?.uid) {
      console.error('No user is currently logged in');
      setRideHistory([]);
      return;
    }

    setRideHistoryLoading(true);
    setRideHistoryError(null);

    try {
      console.log('Fetching ride history for operator:', currentUser.uid);
      
      const response = await fetch('/api/rfid/ride-logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          operatorId: currentUser.uid,
          limit: 50
        })
      });
      
      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('HTTP error response:', errorData);
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('Response data:', data);
      
      if (data.success) {
        setRideHistory(data.data || []);
        setRideHistoryError(null); // Clear any previous errors
        console.log('Ride history updated successfully');
      } else {
        console.error('Failed to fetch ride history:', data.error || 'Unknown error');
        setRideHistoryError(data.error || 'Failed to fetch ride history');
        setRideHistory([]);
      }
    } catch (error) {
      console.error('Error fetching ride history:', error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
      
      // Set a more user-friendly error message
      let errorMessage = 'Failed to load ride history';
      
      if (error.message.includes('Authentication required')) {
        errorMessage = 'Please log in again to view ride history';
      } else if (error.message.includes('Insufficient permissions')) {
        errorMessage = 'You do not have permission to view ride history';
      } else if (error.message.includes('Database connection failed')) {
        errorMessage = 'Database connection failed. Please try again later.';
      } else if (error.message.includes('No ride logs found')) {
        errorMessage = 'No ride history found';
      } else if (error.message.includes('HTTP error')) {
        errorMessage = 'Server error. Please try again later.';
      }
      
      // Set the error message to display to the user
      console.log('User-friendly error message:', errorMessage);
      setRideHistoryError(errorMessage);
      setRideHistory([]);
    } finally {
      setRideHistoryLoading(false);
    }
  }, [currentUser?.uid]); // Only recreate if currentUser.uid changes

  useEffect(() => {
    if (currentUser) {
      fetchRideHistory();
    }
  }, [currentUser, fetchRideHistory]);

  const handleRFIDScan = async () => {
    if (!scanInput.trim() || !selectedRide) return;

    setLoading(true);
    try {
      // Get RFID user data
      const userResult = await getRfidUserByTag(scanInput);
      
      if (!userResult.success) {
        setScanResult({
          approved: false,
          reason: 'Card not found',
          card: null,
          ride: selectedRide
        });
        setShowAlert(true);
        setAlertData({
          type: 'error',
          title: 'Card Not Found',
          message: 'The scanned RFID card was not found in the system.',
          cardId: scanInput
        });
        // Start countdown for error modal
        setIsCountdownActive(true);
        setCountdown(5);
        return;
      }

      const cardData = userResult.data;
      const canAfford = cardData.credits >= selectedRide.price;
      const rideAvailable = selectedRide.isActive;

      let result = {
        card: cardData,
        ride: selectedRide,
        approved: canAfford && rideAvailable,
        reason: ''
      };

      if (!rideAvailable) {
        result.reason = 'Ride is currently under maintenance';
      } else if (!canAfford) {
        result.reason = 'Insufficient credits';
      } else {
        result.reason = 'Access granted';
      }

      setScanResult(result);
      
      // Show alert for user decision
      setShowAlert(true);
      setAlertData({
        type: result.approved ? 'success' : 'error',
        title: result.approved ? 'Access Granted' : 'Access Denied',
        message: result.reason,
        cardId: scanInput,
        guestName: cardData.name,
        rideName: selectedRide.name,
        cost: selectedRide.price,
        balance: cardData.credits,
        approved: result.approved
      });

      // Start countdown for success/error modal
      setIsCountdownActive(true);
      setCountdown(5);

    } catch (error) {
      console.error('Error scanning RFID:', error);
      setScanResult({
        approved: false,
        reason: 'Error processing scan',
        card: null,
        ride: selectedRide
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAlertResponse = async (accepted) => {
    if (!alertData) return;

    try {
      if (accepted && alertData.approved) {
        // Process the approved transaction
        try {
          const response = await fetch('/api/rfid/scan', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              cardId: alertData.cardId,
              rideId: selectedRide.id,
              rideCost: selectedRide.price,
              operatorId: currentUser?.uid
            })
          });

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          const result = await response.json();
          if (result.success) {
            // Update local state
            setRideHistory([{
              id: Date.now().toString(),
              cardId: alertData.cardId,
              ride: alertData.rideName,
              cost: alertData.cost,
              status: 'approved',
              reason: 'Access granted',
              timestamp: new Date(),
              guestName: alertData.guestName
            }, ...rideHistory]);
          } else {
            console.error('Transaction failed:', result.error);
            alert('Failed to process transaction: ' + (result.error || 'Unknown error'));
          }
        } catch (error) {
          console.error('Error processing approved transaction:', error);
          alert('Failed to process transaction: ' + error.message);
        }
      } else {
        // Log rejected transaction
        try {
          const response = await fetch('/api/rfid/ride-logs', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              cardId: alertData.cardId,
              rideId: selectedRide.id,
              cost: selectedRide.price,
              status: 'rejected',
              reason: alertData.reason || 'Operator rejected',
              operatorId: currentUser?.uid,
              timestamp: new Date()
            })
          });

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          // Update local state
          setRideHistory([{
            id: Date.now().toString(),
            cardId: alertData.cardId,
            ride: alertData.rideName,
            cost: alertData.cost,
            status: 'rejected',
            reason: alertData.reason || 'Operator rejected',
            timestamp: new Date(),
            guestName: alertData.guestName
          }, ...rideHistory]);
        } catch (error) {
          console.error('Error logging rejected transaction:', error);
          alert('Failed to log transaction: ' + error.message);
        }
      }
    } catch (error) {
      console.error('Error processing transaction:', error);
    }

    // Clear alert and scan result
    setShowAlert(false);
    setAlertData(null);
    setScanResult(null);
    setScanInput('');
    setIsCountdownActive(false);
    setCountdown(5);
    
    // Focus the input field for next scan
    setTimeout(() => {
      if (scanInputRef.current) {
        scanInputRef.current.focus();
      }
    }, 100);
  };

  const clearScan = () => {
    setScanInput('');
    setScanResult(null);
    // Focus the input field after clearing
    setTimeout(() => {
      if (scanInputRef.current) {
        scanInputRef.current.focus();
      }
    }, 100);
  };

  // Focus input field when component mounts and when tab changes to scan
  useEffect(() => {
    if (activeTab === 'scan' && scanInputRef.current) {
      scanInputRef.current.focus();
    }
  }, [activeTab]);

  if (!currentUser || !selectedRide) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600">Loading operator dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        <div className="p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Ride Operator Dashboard</h1>
            <p className="text-gray-600 mt-2">
              Operating: <span className="font-semibold text-primary">{selectedRide.name}</span>
            </p>
          </div>

          {/* Tab Navigation */}
          <Tabs
            tabs={[
              { id: 'scan', label: 'RFID Scanner' },
              { id: 'history', label: 'Ride History' }
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            className="mb-8"
          />

          {/* RFID Scanner Tab */}
          {activeTab === 'scan' && (
            <div className="space-y-6">
              {/* Scanner Interface */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">RFID Scanner</h3>
                
                {/* Auto-scan Toggle */}
                <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-green-900">Auto-Scan Mode</h4>
                      <p className="text-green-700">Automatically process scans and reset for next card</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        autoScanEnabled 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {autoScanEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setAutoScanEnabled(!autoScanEnabled)}
                      >
                        {autoScanEnabled ? 'Disable' : 'Enable'}
                      </Button>
                    </div>
                  </div>
                </div>
                
                {/* Assigned Ride Display */}
                <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-blue-900">Your Assigned Ride</h4>
                      <p className="text-blue-700">{selectedRide.name} - ${selectedRide.price}</p>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                      selectedRide.isActive 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {selectedRide.isActive ? 'Operational' : 'Maintenance'}
                    </div>
                  </div>
                </div>

                {/* Scanner Input */}
                <div className="flex gap-4 mb-4">
                  <Input
                    ref={scanInputRef}
                    placeholder="Scan RFID card or enter Card ID manually"
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    className="flex-1"
                    onKeyPress={(e) => e.key === 'Enter' && handleRFIDScan()}
                    autoFocus
                  />
                  <Button 
                    onClick={handleRFIDScan} 
                    loading={loading}
                    disabled={!scanInput.trim() || !selectedRide.isActive}
                  >
                    Scan Card
                  </Button>
                  <Button 
                    onClick={clearScan} 
                    variant="outline"
                  >
                    Clear
                  </Button>
                </div>

                
              </Card>

              {/* Scan Result */}
              {scanResult && (
                <Card className={`p-6 border-2 ${
                  scanResult.approved ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                }`}>
                  <div className="flex items-center mb-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      scanResult.approved ? 'bg-green-100' : 'bg-red-100'
                    }`}>
                      {scanResult.approved ? (
                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      )}
                    </div>
                    <div className="ml-4">
                      <h3 className={`text-lg font-semibold ${
                        scanResult.approved ? 'text-green-900' : 'text-red-900'
                      }`}>
                        {scanResult.approved ? 'ACCESS GRANTED' : 'ACCESS DENIED'}
                      </h3>
                      <p className={`text-sm ${
                        scanResult.approved ? 'text-green-700' : 'text-red-700'
                      }`}>
                        {scanResult.reason}
                      </p>
                    </div>
                  </div>

                  {scanResult.card && (
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Card ID:</span>
                        <span className="font-medium">{scanResult.card.tag_id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Guest:</span>
                        <span className="font-medium">{scanResult.card.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Ride:</span>
                        <span className="font-medium">{scanResult.ride.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Cost:</span>
                        <span className="font-medium">${scanResult.ride.price}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Balance:</span>
                        <span className={`font-bold ${
                          scanResult.card.credits >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          ${scanResult.card.credits}
                        </span>
                      </div>
                    </div>
                  )}
                </Card>
              )}
            </div>
          )}

          {/* Ride History Tab */}
          {activeTab === 'history' && (
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Ride Access History</h3>
                                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={fetchRideHistory}
                        disabled={rideHistoryLoading}
                      >
                        {rideHistoryLoading ? 'Refreshing...' : 'Refresh'}
                      </Button>
              </div>
              
              <div className="overflow-x-auto">
                <Table striped hover>
                  <TableHead>
                    <TableRow>
                      <TableHeader>Time</TableHeader>
                      <TableHeader>Card ID</TableHeader>
                      <TableHeader>Guest</TableHeader>
                      <TableHeader>Ride</TableHeader>
                      <TableHeader>Cost</TableHeader>
                      <TableHeader>Status</TableHeader>
                      <TableHeader>Reason</TableHeader>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rideHistoryLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                          <div className="flex flex-col items-center space-y-2">
                            <svg className="animate-spin w-8 h-8 text-blue-500" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span className="font-medium">Loading ride history...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : rideHistoryError ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-red-500 py-8">
                          <div className="flex flex-col items-center space-y-2">
                            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                            <span className="font-medium">{rideHistoryError}</span>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => {
                                setRideHistoryError(null);
                                fetchRideHistory();
                              }}
                            >
                              Try Again
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : rideHistory.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                          No ride history found
                        </TableCell>
                      </TableRow>
                    ) : (
                      rideHistory.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="text-sm text-gray-600">
                            {new Date(entry.timestamp).toLocaleTimeString()}
                          </TableCell>
                          <TableCell className="font-mono text-sm">{entry.cardId}</TableCell>
                          <TableCell>{entry.guestName}</TableCell>
                          <TableCell>{entry.ride}</TableCell>
                          <TableCell>${entry.cost}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              entry.status === 'approved' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {entry.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-gray-600">
                            {entry.reason || 'Access granted'}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Alert Modal with Countdown */}
      {showAlert && alertData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            {/* Countdown Timer */}
            {isCountdownActive && (
              <div className="absolute top-4 right-4">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500">Auto-close in:</span>
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <span className="text-blue-600 font-bold text-sm">{countdown}</span>
                  </div>
                </div>
              </div>
            )}
            
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
              alertData.type === 'success' ? 'bg-green-100' : 'bg-red-100'
            }`}>
              {alertData.type === 'success' ? (
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </div>
            
            <h3 className={`text-lg font-semibold text-center mb-2 ${
              alertData.type === 'success' ? 'text-green-900' : 'text-red-900'
            }`}>
              {alertData.title}
            </h3>
            
            <p className="text-gray-600 text-center mb-6">
              {alertData.message}
            </p>

            <div className="space-y-3">
              {alertData.approved && (
                <div className="bg-gray-50 p-3 rounded-lg text-sm">
                  <div className="flex justify-between mb-1">
                    <span>Guest:</span>
                    <span className="font-medium">{alertData.guestName}</span>
                  </div>
                  <div className="flex justify-between mb-1">
                    <span>Ride:</span>
                    <span className="font-medium">{alertData.rideName}</span>
                  </div>
                  <div className="flex justify-between mb-1">
                    <span>Cost:</span>
                    <span className="font-medium">${alertData.cost}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Balance:</span>
                    <span className="font-medium">${alertData.balance}</span>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                {alertData.approved ? (
                  <>
                    <Button 
                      onClick={() => handleAlertResponse(true)}
                      className="flex-1"
                      variant="outline"
                    >
                      Accept & Grant Access
                    </Button>
                    <Button 
                      onClick={() => handleAlertResponse(false)}
                      className="flex-1"
                      variant="outline"
                    >
                      Reject
                    </Button>
                  </>
                ) : (
                  <Button 
                    onClick={() => handleAlertResponse(false)}
                    className="w-full"
                  >
                    OK
                  </Button>
                )}
              </div>
              
              {/* Manual Close Button */}
              <Button 
                onClick={handleAutoClose}
                variant="outline"
                className="w-full"
              >
                Close Now
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
