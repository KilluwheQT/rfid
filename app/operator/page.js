'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Tabs from '@/components/ui/Tabs';
import Table, { TableHead, TableBody, TableRow, TableHeader, TableCell } from '@/components/ui/Table';

export default function OperatorDashboard() {
  const [activeTab, setActiveTab] = useState('scan');
  const [scanInput, setScanInput] = useState('');
  const [selectedRide, setSelectedRide] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [rideHistory, setRideHistory] = useState([]);
  const [rides, setRides] = useState([
    { id: 'dragon-coaster', name: 'Dragon Coaster', cost: 20, minHeight: 120, status: 'active' },
    { id: 'magic-carousel', name: 'Magic Carousel', cost: 15, minHeight: 0, status: 'active' },
    { id: 'thunder-mountain', name: 'Thunder Mountain', cost: 30, minHeight: 140, status: 'active' },
    { id: 'fairy-wheel', name: 'Fairy Wheel', cost: 20, minHeight: 100, status: 'active' },
    { id: 'space-adventure', name: 'Space Adventure', cost: 25, minHeight: 130, status: 'maintenance' },
    { id: 'pirate-ship', name: 'Pirate Ship', cost: 18, minHeight: 110, status: 'active' }
  ]);

  useEffect(() => {
    // Set default ride to first active ride
    const firstActiveRide = rides.find(ride => ride.status === 'active');
    if (firstActiveRide) {
      setSelectedRide(firstActiveRide.id);
    }
    
    fetchRideHistory();
  }, [rides]);

  const fetchRideHistory = async () => {
    // Mock ride history data
    const mockHistory = [
      { id: 'LOG001', cardId: 'RFID-001', ride: 'Dragon Coaster', cost: 20, status: 'approved', timestamp: new Date(), guestName: 'John Doe' },
      { id: 'LOG002', cardId: 'RFID-002', ride: 'Magic Carousel', cost: 15, status: 'approved', timestamp: new Date(), guestName: 'Jane Smith' },
      { id: 'LOG003', cardId: 'RFID-003', ride: 'Thunder Mountain', cost: 30, status: 'denied', reason: 'Insufficient funds', timestamp: new Date(), guestName: 'Bob Johnson' },
      { id: 'LOG004', cardId: 'RFID-004', ride: 'Dragon Coaster', cost: 20, status: 'approved', timestamp: new Date(), guestName: 'Alice Brown' },
      { id: 'LOG005', cardId: 'RFID-005', ride: 'Fairy Wheel', cost: 20, status: 'approved', timestamp: new Date(), guestName: 'Charlie Wilson' }
    ];
    setRideHistory(mockHistory);
  };

  const simulateRFIDScan = async () => {
    if (!scanInput.trim() || !selectedRide) return;

    setLoading(true);
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Mock card data
      const mockCardData = {
        cardId: scanInput,
        balance: Math.floor(Math.random() * 200) + 10,
        guestName: 'Guest ' + scanInput.slice(-3),
        isActive: true,
        lastUsed: new Date()
      };

      const selectedRideData = rides.find(ride => ride.id === selectedRide);
      const canAfford = mockCardData.balance >= selectedRideData.cost;
      const rideAvailable = selectedRideData.status === 'active';

      let result = {
        card: mockCardData,
        ride: selectedRideData,
        approved: canAfford && rideAvailable,
        reason: ''
      };

      if (!rideAvailable) {
        result.reason = 'Ride is currently under maintenance';
      } else if (!canAfford) {
        result.reason = 'Insufficient funds';
      } else {
        result.reason = 'Access granted';
        // Deduct cost from balance
        result.card.balance -= selectedRideData.cost;
      }

      setScanResult(result);

      // Add to ride history
      const newLogEntry = {
        id: `LOG${Date.now()}`,
        cardId: scanInput,
        ride: selectedRideData.name,
        cost: selectedRideData.cost,
        status: result.approved ? 'approved' : 'denied',
        reason: result.approved ? undefined : result.reason,
        timestamp: new Date(),
        guestName: mockCardData.guestName
      };

      setRideHistory([newLogEntry, ...rideHistory]);
      
    } catch (error) {
      console.error('Error scanning RFID:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearScan = () => {
    setScanInput('');
    setScanResult(null);
  };

  const quickScan = (cardId) => {
    setScanInput(cardId);
  };

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        <div className="p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Ride Operator Dashboard</h1>
            <p className="text-gray-600 mt-2">RFID scanning and ride access control</p>
          </div>

          {/* Tab Navigation */}
          <Tabs
            tabs={[
              { id: 'scan', label: 'RFID Scanner' },
              { id: 'history', label: 'Ride History' },
              { id: 'rides', label: 'Ride Status' }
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
                
                {/* Ride Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Ride
                  </label>
                  <select
                    value={selectedRide}
                    onChange={(e) => setSelectedRide(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Select a ride...</option>
                    {rides.filter(ride => ride.status === 'active').map((ride) => (
                      <option key={ride.id} value={ride.id}>
                        {ride.name} - ${ride.cost}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Scanner Input */}
                <div className="flex gap-4 mb-4">
                  <Input
                    placeholder="Scan RFID card or enter Card ID manually"
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    className="flex-1"
                    onKeyPress={(e) => e.key === 'Enter' && simulateRFIDScan()}
                  />
                  <Button 
                    onClick={simulateRFIDScan} 
                    loading={loading}
                    disabled={!scanInput.trim() || !selectedRide}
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

                {/* Quick scan buttons */}
                <div className="flex gap-2 flex-wrap">
                  <p className="text-sm text-gray-600 w-full mb-2">Quick scan (demo):</p>
                  {['RFID-001', 'RFID-002', 'RFID-003', 'RFID-004', 'RFID-LOW'].map((id) => (
                    <button
                      key={id}
                      onClick={() => quickScan(id)}
                      className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </Card>

              {/* Scan Result */}
              {scanResult && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className={`p-6 border-2 ${scanResult.approved ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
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
                        <h3 className={`text-lg font-semibold ${scanResult.approved ? 'text-green-900' : 'text-red-900'}`}>
                          {scanResult.approved ? 'ACCESS GRANTED' : 'ACCESS DENIED'}
                        </h3>
                        <p className={`text-sm ${scanResult.approved ? 'text-green-700' : 'text-red-700'}`}>
                          {scanResult.reason}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Card ID:</span>
                        <span className="font-medium">{scanResult.card.cardId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Guest:</span>
                        <span className="font-medium">{scanResult.card.guestName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Ride:</span>
                        <span className="font-medium">{scanResult.ride.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Cost:</span>
                        <span className="font-medium">${scanResult.ride.cost}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Balance:</span>
                        <span className={`font-bold ${scanResult.card.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          ${scanResult.card.balance}
                        </span>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Ride Information</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Ride Name:</span>
                        <span className="font-medium">{scanResult.ride.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Cost:</span>
                        <span className="font-medium">${scanResult.ride.cost}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Min Height:</span>
                        <span className="font-medium">
                          {scanResult.ride.minHeight > 0 ? `${scanResult.ride.minHeight}cm` : 'No restriction'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Status:</span>
                        <span className={`font-medium ${scanResult.ride.status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
                          {scanResult.ride.status === 'active' ? 'Operational' : 'Maintenance'}
                        </span>
                      </div>
                    </div>

                    {scanResult.approved && (
                      <div className="mt-4 p-3 bg-green-100 rounded-lg">
                        <p className="text-green-800 font-medium text-center">
                          ✓ Guest may proceed to ride
                        </p>
                      </div>
                    )}
                  </Card>
                </div>
              )}
            </div>
          )}

          {/* Ride History Tab */}
          {activeTab === 'history' && (
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Ride Access History</h3>
                <Button variant="outline" size="sm">
                  Export Log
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
                    {rideHistory.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="text-sm text-gray-600">
                          {entry.timestamp.toLocaleTimeString()}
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
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}

          {/* Ride Status Tab */}
          {activeTab === 'rides' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rides.map((ride) => (
                <Card key={ride.id} className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">{ride.name}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      ride.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {ride.status}
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Cost:</span>
                      <span className="font-medium">${ride.cost}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Min Height:</span>
                      <span className="font-medium">
                        {ride.minHeight > 0 ? `${ride.minHeight}cm` : 'No restriction'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Today&apos;s Rides:</span>
                      <span className="font-medium">{Math.floor(Math.random() * 100) + 20}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
