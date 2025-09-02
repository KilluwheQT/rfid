'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Card from './ui/Card';
import Button from './ui/Button';

export default function RfidScanner({ onRfidScanned, isActive = true, className = '' }) {
  const [isScanning, setIsScanning] = useState(false);
  const [lastScannedCard, setLastScannedCard] = useState('');
  const [scanHistory, setScanHistory] = useState([]);
  const inputRef = useRef(null);

  const handleRfidScan = useCallback((rfidData) => {
    if (!rfidData || rfidData.length < 8) return; // Minimum RFID length check
    
    const scanRecord = {
      rfid: rfidData,
      timestamp: new Date(),
      id: Date.now()
    };

    setScanHistory(prev => [scanRecord, ...prev.slice(0, 9)]); // Keep last 10 scans
    onRfidScanned(rfidData);
    setIsScanning(false);
  }, [onRfidScanned]);

  // Simulate RFID scanner input detection
  useEffect(() => {
    if (!isActive) return;

    const handleKeyPress = (event) => {
      // Only capture input when the scanner input is focused
      if (document.activeElement !== inputRef.current) return;
      
      // RFID scanners typically send data followed by Enter key
      if (event.key === 'Enter' && lastScannedCard.length > 0) {
        handleRfidScan(lastScannedCard);
        setLastScannedCard('');
        return;
      }

      // Accumulate RFID data (typically numeric)
      if (/^[0-9a-zA-Z]$/.test(event.key)) {
        setLastScannedCard(prev => prev + event.key);
        setIsScanning(true);
        
        // Clear scanning state after 100ms of no input
        setTimeout(() => {
          setIsScanning(false);
        }, 100);
      }
    };

    document.addEventListener('keypress', handleKeyPress);
    return () => document.removeEventListener('keypress', handleKeyPress);
  }, [lastScannedCard, isActive, handleRfidScan]);

  const simulateRfidScan = (sampleRfid) => {
    handleRfidScan(sampleRfid);
  };

  return (
    <Card className={`p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">RFID Scanner</h3>
        <div className={`w-3 h-3 rounded-full ${isActive ? (isScanning ? 'bg-yellow-500 animate-pulse' : 'bg-green-500') : 'bg-gray-400'}`} />
      </div>

      {/* Visible input to capture RFID scanner data */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Click here and scan RFID card:
        </label>
        <input
          ref={inputRef}
          type="text"
          value={lastScannedCard}
          onChange={() => {}} // Controlled by keypress handler
          placeholder="Click here and scan RFID card..."
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          onFocus={() => setLastScannedCard('')}
        />
      </div>

      <div className="space-y-4">
        {/* Scanner Status */}
        <div className="text-center p-4 bg-gray-50 rounded-lg">
          {isActive ? (
            <>
              {isScanning ? (
                <div className="text-yellow-600">
                  <div className="animate-spin w-6 h-6 border-2 border-yellow-600 border-t-transparent rounded-full mx-auto mb-2" />
                  <p className="font-medium">Scanning RFID Card...</p>
                  <p className="text-sm">Data: {lastScannedCard}</p>
                </div>
              ) : (
                <div className="text-green-600">
                  <div className="w-6 h-6 bg-green-600 rounded-full mx-auto mb-2" />
                  <p className="font-medium">Ready to Scan</p>
                  <p className="text-sm text-gray-600">Place RFID card near scanner</p>
                </div>
              )}
            </>
          ) : (
            <div className="text-gray-500">
              <div className="w-6 h-6 bg-gray-400 rounded-full mx-auto mb-2" />
              <p className="font-medium">Scanner Inactive</p>
            </div>
          )}
        </div>


        {/* Recent Scans */}
        {scanHistory.length > 0 && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Recent Scans:</p>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {scanHistory.map((scan) => (
                <div key={scan.id} className="flex justify-between items-center text-xs bg-white p-2 rounded border">
                  <span className="font-mono">{scan.rfid}</span>
                  <span className="text-gray-500">{scan.timestamp.toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
