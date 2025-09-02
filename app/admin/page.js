'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy, limit, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { signUpWithRole, USER_ROLES } from '@/lib/auth';
import { 
  getAllRfidUsers, 
  getRecentTransactions, 
  addTransaction,
  getAllRides,
  updateRidePrice,
  initializeRides,
  addRide,
  toggleRideStatus 
} from '@/lib/database';
import Sidebar from '@/components/layout/Sidebar';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Loading from '@/components/ui/Loading';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalGuests: 0,
    activeCards: 0,
    totalTransactions: 0
  });
  const [revenueData, setRevenueData] = useState([]);
  const [ridePopularity, setRidePopularity] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUserModal, setShowUserModal] = useState(false);
  const [userFormData, setUserFormData] = useState({
    displayName: '',
    username: '',
    password: '',
    role: 'guest',
    assignedRide: ''
  });
  const [userLoading, setUserLoading] = useState(false);
  const [userError, setUserError] = useState('');
  const [userSuccess, setUserSuccess] = useState('');
  const [usernameAvailable, setUsernameAvailable] = useState(true);
  const [rides, setRides] = useState([]);
  const [showRideModal, setShowRideModal] = useState(false);
  const [selectedRide, setSelectedRide] = useState(null);
  const [newPrice, setNewPrice] = useState('');
  const [showAddRideModal, setShowAddRideModal] = useState(false);
  const [newRideData, setNewRideData] = useState({ name: '', price: '' });
  const [addRideLoading, setAddRideLoading] = useState(false);

  useEffect(() => {
    fetchDashboardData();
    fetchRides();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch real RFID users from Firebase
      const usersResult = await getAllRfidUsers();
      const activeCards = usersResult.success ? usersResult.data.length : 0;
      
      // Fetch real transactions from Firebase
      const transactionsResult = await getRecentTransactions(100);
      let realTransactions = [];
      let totalRevenue = 0;
      let totalTransactionCount = 0;
      
      if (transactionsResult.success) {
        realTransactions = transactionsResult.data.map(transaction => ({
          ...transaction,
          timestamp: transaction.timestamp?.toDate ? transaction.timestamp.toDate() : new Date(transaction.timestamp)
        }));
        
        totalTransactionCount = realTransactions.length;
        
        // Calculate revenue from transactions
        totalRevenue = realTransactions
          .filter(t => t.amount > 0)
          .reduce((sum, t) => sum + t.amount, 0);
      }
      
      // Generate revenue trend data based on real transactions
      const today = new Date();
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dayStart = new Date(date.setHours(0, 0, 0, 0));
        const dayEnd = new Date(date.setHours(23, 59, 59, 999));
        
        const dayTransactions = realTransactions.filter(t => 
          t.timestamp >= dayStart && t.timestamp <= dayEnd
        );
        
        const dayRevenue = dayTransactions
          .filter(t => t.amount > 0)
          .reduce((sum, t) => sum + t.amount, 0);
          
        const dayGuests = new Set(dayTransactions.map(t => t.cardId)).size;
        
        return {
          date: dayStart.toISOString().split('T')[0],
          revenue: dayRevenue,
          guests: dayGuests
        };
      }).reverse();
      
      setRevenueData(last7Days);
      
      // Calculate total guests from unique card IDs
      const uniqueCards = new Set(realTransactions.map(t => t.cardId));
      const totalGuests = uniqueCards.size;

      // Analyze transaction types for ride popularity
      const rideTransactions = realTransactions.filter(t => t.type.includes('Ride') || t.type === 'Credit Added');
      const rideStats = {};
      
      rideTransactions.forEach(t => {
        const rideName = t.type === 'Credit Added' ? 'Credit Top-up' : t.type;
        if (!rideStats[rideName]) {
          rideStats[rideName] = { name: rideName, rides: 0, revenue: 0 };
        }
        rideStats[rideName].rides += 1;
        rideStats[rideName].revenue += Math.abs(t.amount);
      });
      
      const ridePopularityData = Object.values(rideStats).slice(0, 6);
      setRidePopularity(ridePopularityData.length > 0 ? ridePopularityData : [
        { name: 'No Data', rides: 1, revenue: 0 }
      ]);
      
      setStats({
        totalRevenue,
        totalGuests,
        activeCards,
        totalTransactions: totalTransactionCount
      });

      // Set recent transactions (last 5)
      setRecentTransactions(realTransactions.slice(0, 5));

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRides = async () => {
    try {
      const result = await getAllRides();
      if (result.success) {
        setRides(result.data);
      } else {
        // Initialize rides if none exist
        await initializeRides();
        const retryResult = await getAllRides();
        if (retryResult.success) {
          setRides(retryResult.data);
        }
      }
    } catch (error) {
      console.error('Error fetching rides:', error);
    }
  };

  const COLORS = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe', '#00f2fe'];

  const handleUserFormChange = (e) => {
    setUserFormData({
      ...userFormData,
      [e.target.name]: e.target.value
    });
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserLoading(true);
    setUserError('');
    setUserSuccess('');

    if (userFormData.password.length < 6) {
      setUserError('Password must be at least 6 characters');
      setUserLoading(false);
      return;
    }

    if (!usernameAvailable) {
      setUserError('Username is already taken');
      setUserLoading(false);
      return;
    }

    try {
      await signUpWithRole(
        userFormData.username,
        userFormData.password,
        userFormData.displayName,
        userFormData.role,
        userFormData.role === 'operator' ? userFormData.assignedRide : null
      );
      
      setUserSuccess('User created successfully!');
      setUserFormData({
        displayName: '',
        username: '',
        password: '',
        role: 'guest',
        assignedRide: ''
      });
      setUsernameAvailable(true);
      
      // Close modal after a short delay
      setTimeout(() => {
        setShowUserModal(false);
        setUserSuccess('');
      }, 2000);
    } catch (error) {
      setUserError(error.message);
    } finally {
      setUserLoading(false);
    }
  };

  const openUserModal = () => {
    setShowUserModal(true);
    setUserError('');
    setUserSuccess('');
    setUsernameAvailable(true);
  };

  const handleUpdateRidePrice = async () => {
    if (!selectedRide || !newPrice) return;
    
    try {
      const result = await updateRidePrice(selectedRide.id, parseFloat(newPrice));
      if (result.success) {
        await fetchRides();
        setShowRideModal(false);
        setSelectedRide(null);
        setNewPrice('');
        alert('Ride price updated successfully!');
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error updating ride price:', error);
      alert('Error updating ride price');
    }
  };

  const openRideModal = (ride) => {
    setSelectedRide(ride);
    setNewPrice(ride.price.toString());
    setShowRideModal(true);
  };

  const handleAddRide = async (e) => {
    e.preventDefault();
    if (!newRideData.name.trim() || !newRideData.price) return;
    
    setAddRideLoading(true);
    try {
      const result = await addRide(newRideData.name.trim(), parseFloat(newRideData.price));
      if (result.success) {
        await fetchRides();
        setShowAddRideModal(false);
        setNewRideData({ name: '', price: '' });
        alert('Ride added successfully!');
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error adding ride:', error);
      alert('Error adding ride');
    } finally {
      setAddRideLoading(false);
    }
  };

  const handleToggleRideStatus = async (rideId) => {
    try {
      const result = await toggleRideStatus(rideId);
      if (result.success) {
        await fetchRides();
        alert(result.message);
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error toggling ride status:', error);
      alert('Error updating ride status');
    }
  };

  const checkUsernameAvailability = async (username) => {
    if (username.length < 3) {
      setUsernameAvailable(false);
      return;
    }
    
    try {
      const { isUsernameAvailable } = await import('@/lib/auth');
      const available = await isUsernameAvailable(username);
      setUsernameAvailable(available);
    } catch (error) {
      console.error('Error checking username availability:', error);
      setUsernameAvailable(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <Loading variant="spinner" size="xl" text="Loading dashboard..." />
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
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600 mt-2">Complete overview of FantasyLand operations</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-green-100">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">${stats.totalRevenue.toLocaleString()}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-blue-100">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Guests</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalGuests.toLocaleString()}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-purple-100">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Cards</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.activeCards.toLocaleString()}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-orange-100">
                  <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Transactions</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalTransactions.toLocaleString()}</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Revenue Chart */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend (Last 7 Days)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#667eea" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </Card>

            {/* Ride Popularity */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Ride Popularity</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={ridePopularity}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="rides"
                  >
                    {ridePopularity.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </div>

          {/* Revenue by Ride */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue by Ride</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={ridePopularity}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#764ba2" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            {/* Recent Transactions */}
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Transactions</h3>
                <Button variant="ghost" size="sm">View All</Button>
              </div>
              <div className="space-y-4">
                {recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{transaction.cardId}</p>
                      <p className="text-sm text-gray-600">
                        {transaction.type} {transaction.ride && `- ${transaction.ride}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-medium ${transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {transaction.amount > 0 ? '+' : ''}${Math.abs(transaction.amount)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {transaction.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Ride Management */}
          <Card className="p-6 mb-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Ride Management</h3>
              <Button onClick={() => setShowAddRideModal(true)}>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add New Ride
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rides.map((ride) => (
                <div key={ride.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-gray-900">{ride.name}</h4>
                    <button
                      onClick={() => handleToggleRideStatus(ride.id)}
                      className={`px-2 py-1 text-xs rounded-full cursor-pointer hover:opacity-80 transition-opacity ${
                        ride.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {ride.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                  <p className="text-2xl font-bold text-primary-600 mb-3">₱{ride.price}</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => openRideModal(ride)}
                  >
                    Update Price
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          {/* Quick Actions */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button variant="outline" className="p-4 h-auto flex-col" onClick={openUserModal}>
                <svg className="w-6 h-6 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                </svg>
                Manage Users
              </Button>
              <Button variant="outline" className="p-4 h-auto flex-col">
                <svg className="w-6 h-6 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                System Settings
              </Button>
              <Button variant="outline" className="p-4 h-auto flex-col">
                <svg className="w-6 h-6 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export Reports
              </Button>
              <Button variant="outline" className="p-4 h-auto flex-col">
                <svg className="w-6 h-6 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                System Status
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* User Management Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Create New User</h3>
                <button
                  onClick={() => {
                    setShowUserModal(false);
                    setUserFormData({
                      displayName: '',
                      username: '',
                      password: '',
                      role: 'guest'
                    });
                    setUsernameAvailable(true);
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateUser} className="p-6 space-y-4">
              {userError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-red-600 text-sm">{userError}</p>
                </div>
              )}

              {userSuccess && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-green-600 text-sm">{userSuccess}</p>
                </div>
              )}

              <Input
                label="Full Name"
                type="text"
                name="displayName"
                value={userFormData.displayName}
                onChange={handleUserFormChange}
                placeholder="Enter full name"
                required
              />

              <Input
                label="Username"
                type="text"
                name="username"
                value={userFormData.username}
                onChange={(e) => {
                  handleUserFormChange(e);
                  if (e.target.value.length >= 3) {
                    checkUsernameAvailability(e.target.value);
                  }
                }}
                placeholder="Enter username (min 3 characters)"
                required
              />
              {userFormData.username.length >= 3 && (
                <div className={`text-sm ${usernameAvailable ? 'text-green-600' : 'text-red-600'}`}>
                  {usernameAvailable ? '✓ Username available' : '✗ Username already taken'}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role
                </label>
                <select
                  name="role"
                  value={userFormData.role}
                  onChange={handleUserFormChange}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  required
                >
                  <option value="guest">Guest</option>
                  <option value="operator">Ride Operator</option>
                  <option value="cashier">Cashier</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              {userFormData.role === 'operator' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assigned Ride
                  </label>
                  <select
                    name="assignedRide"
                    value={userFormData.assignedRide}
                    onChange={handleUserFormChange}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required={userFormData.role === 'operator'}
                  >
                    <option value="">Select a ride</option>
                    {rides.filter(ride => ride.isActive).map((ride) => (
                      <option key={ride.id} value={ride.id}>
                        {ride.name} - ₱{ride.price}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <Input
                label="Password"
                type="password"
                name="password"
                value={userFormData.password}
                onChange={handleUserFormChange}
                placeholder="Enter password (min 6 characters)"
                required
              />

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowUserModal(false);
                    setUserFormData({
                      displayName: '',
                      username: '',
                      password: '',
                      role: 'guest'
                    });
                    setUsernameAvailable(true);
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  loading={userLoading}
                  disabled={!userFormData.username || !userFormData.password || !userFormData.displayName || !usernameAvailable || (userFormData.role === 'operator' && !userFormData.assignedRide)}
                >
                  Create User
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ride Price Update Modal */}
      {showRideModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Update Ride Price</h3>
                <button
                  onClick={() => {
                    setShowRideModal(false);
                    setSelectedRide(null);
                    setNewPrice('');
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {selectedRide && (
                <>
                  <div className="text-center mb-4">
                    <h4 className="text-lg font-medium text-gray-900">{selectedRide.name}</h4>
                    <p className="text-gray-600">Current Price: ₱{selectedRide.price}</p>
                  </div>

                  <Input
                    label="New Price"
                    type="number"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="Enter new price"
                    required
                  />

                  <div className="flex gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowRideModal(false);
                        setSelectedRide(null);
                        setNewPrice('');
                      }}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleUpdateRidePrice}
                      className="flex-1"
                      disabled={!newPrice || parseFloat(newPrice) <= 0}
                    >
                      Update Price
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add New Ride Modal */}
      {showAddRideModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Add New Ride</h3>
                <button
                  onClick={() => {
                    setShowAddRideModal(false);
                    setNewRideData({ name: '', price: '' });
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <form onSubmit={handleAddRide} className="p-6 space-y-4">
              <Input
                label="Ride Name"
                type="text"
                value={newRideData.name}
                onChange={(e) => setNewRideData({ ...newRideData, name: e.target.value })}
                placeholder="Enter ride name"
                required
              />

              <Input
                label="Price (₱)"
                type="number"
                value={newRideData.price}
                onChange={(e) => setNewRideData({ ...newRideData, price: e.target.value })}
                placeholder="Enter ride price"
                min="1"
                step="0.01"
                required
              />

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAddRideModal(false);
                    setNewRideData({ name: '', price: '' });
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  loading={addRideLoading}
                  disabled={!newRideData.name.trim() || !newRideData.price || parseFloat(newRideData.price) <= 0}
                >
                  Add Ride
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
