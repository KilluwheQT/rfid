'use client';

import { useState, useEffect } from 'react';
import { 
  getAllRfidUsers, 
  getRfidUserByTag, 
  addRfidUser, 
  updateUserCredits,
  addCreditsToUser,
  deductCreditsFromUser,
  deleteRfidUser,
  searchUsersByName,
  initializeDatabase
} from '../lib/database';
import Card from './ui/Card';
import Button from './ui/Button';

export default function RfidManager() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [newUser, setNewUser] = useState({ tagId: '', name: '', credits: 0 });
  const [selectedUser, setSelectedUser] = useState(null);
  const [creditAmount, setCreditAmount] = useState(0);

  // Load all users on component mount
  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const result = await getAllRfidUsers();
      if (result.success) {
        setUsers(result.data);
      } else {
        console.error('Failed to load users:', result.error);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    }
    setLoading(false);
  };

  const handleInitializeDatabase = async () => {
    setLoading(true);
    try {
      const result = await initializeDatabase();
      if (result.success) {
        await loadUsers();
        alert('Database initialized successfully!');
      } else {
        alert('Failed to initialize database: ' + result.error);
      }
    } catch (error) {
      alert('Error initializing database: ' + error.message);
    }
    setLoading(false);
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!newUser.tagId || !newUser.name) return;

    setLoading(true);
    try {
      const result = await addRfidUser(newUser.tagId, newUser.name, parseInt(newUser.credits));
      if (result.success) {
        setNewUser({ tagId: '', name: '', credits: 0 });
        await loadUsers();
        alert('User added successfully!');
      } else {
        alert('Failed to add user: ' + result.error);
      }
    } catch (error) {
      alert('Error adding user: ' + error.message);
    }
    setLoading(false);
  };

  const handleSearchUser = async () => {
    if (!searchTerm) {
      loadUsers();
      return;
    }

    setLoading(true);
    try {
      // Try searching by tag ID first
      if (searchTerm.length >= 8) {
        const tagResult = await getRfidUserByTag(searchTerm);
        if (tagResult.success) {
          setUsers([tagResult.data]);
          setLoading(false);
          return;
        }
      }

      // Search by name
      const result = await searchUsersByName(searchTerm);
      if (result.success) {
        setUsers(result.data);
      } else {
        console.error('Search failed:', result.error);
      }
    } catch (error) {
      console.error('Error searching:', error);
    }
    setLoading(false);
  };

  const handleAddCredits = async () => {
    if (!selectedUser || creditAmount <= 0) return;

    setLoading(true);
    try {
      const result = await addCreditsToUser(selectedUser.tag_id, parseInt(creditAmount));
      if (result.success) {
        await loadUsers();
        setCreditAmount(0);
        setSelectedUser(null);
        alert('Credits added successfully!');
      } else {
        alert('Failed to add credits: ' + result.error);
      }
    } catch (error) {
      alert('Error adding credits: ' + error.message);
    }
    setLoading(false);
  };

  const handleDeductCredits = async () => {
    if (!selectedUser || creditAmount <= 0) return;

    setLoading(true);
    try {
      const result = await deductCreditsFromUser(selectedUser.tag_id, parseInt(creditAmount));
      if (result.success) {
        await loadUsers();
        setCreditAmount(0);
        setSelectedUser(null);
        alert('Credits deducted successfully!');
      } else {
        alert('Failed to deduct credits: ' + result.error);
      }
    } catch (error) {
      alert('Error deducting credits: ' + error.message);
    }
    setLoading(false);
  };

  const handleDeleteUser = async (tagId) => {
    if (!confirm('Are you sure you want to delete this user?')) return;

    setLoading(true);
    try {
      const result = await deleteRfidUser(tagId);
      if (result.success) {
        await loadUsers();
        alert('User deleted successfully!');
      } else {
        alert('Failed to delete user: ' + result.error);
      }
    } catch (error) {
      alert('Error deleting user: ' + error.message);
    }
    setLoading(false);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">RFID User Management</h1>

      {/* Initialize Database Button */}
      <Card className="mb-6 p-4">
        <h2 className="text-xl font-semibold mb-3">Database Setup</h2>
        <Button 
          onClick={() => handleInitializeDatabase()}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700"
        >  
          Initialize Database with Sample Data
        </Button>
      </Card>

      {/* Add New User Form */}
      <Card className="mb-6 p-4">
        <h2 className="text-xl font-semibold mb-3">Add New User</h2>
        <form onSubmit={(e) => handleAddUser(e)} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            type="text"
            placeholder="Tag ID"
            value={newUser.tagId}
            onChange={(e) => setNewUser({...newUser, tagId: e.target.value})}
            className="border rounded px-3 py-2"
            required
          />
          <input
            type="text"
            placeholder="Name"
            value={newUser.name}
            onChange={(e) => setNewUser({...newUser, name: e.target.value})}
            className="border rounded px-3 py-2"
            required
          />
          <input
            type="number"
            placeholder="Credits (₱)"
            value={newUser.credits}
            onChange={(e) => setNewUser({...newUser, credits: e.target.value})}
            className="border rounded px-3 py-2"
            min="0"
          />
          <Button type="submit" disabled={loading}>
            Add User
          </Button>
        </form>
      </Card>

      {/* Search Users */}
      <Card className="mb-6 p-4">
        <h2 className="text-xl font-semibold mb-3">Search Users</h2>
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Search by name or tag ID"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border rounded px-3 py-2 flex-1"
          />
          <Button onClick={() => handleSearchUser()} disabled={loading}>
            Search
          </Button>
          <Button onClick={() => loadUsers()} disabled={loading} variant="outline">
            Show All
          </Button>
        </div>
      </Card>

      {/* Credit Management */}
      {selectedUser && (
        <Card className="mb-6 p-4">
          <h2 className="text-xl font-semibold mb-3">
            Manage Credits for {selectedUser.name}
          </h2>
          <div className="flex gap-4 items-center">
            <span>Current Credits: ₱{selectedUser.credits}</span>
            <input
              type="number"
              placeholder="Amount"
              value={creditAmount}
              onChange={(e) => setCreditAmount(e.target.value)}
              className="border rounded px-3 py-2 w-32"
              min="1"
            />
            <Button onClick={() => handleAddCredits()} disabled={loading}>
              Add Credits
            </Button>
            <Button onClick={() => handleDeductCredits()} disabled={loading} variant="outline">
              Deduct Credits
            </Button>
            <Button onClick={() => setSelectedUser(null)} variant="outline">
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* Users List */}
      <Card className="p-4">
        <h2 className="text-xl font-semibold mb-3">RFID Users</h2>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Tag ID</th>
                  <th className="text-left p-2">Name</th>
                  <th className="text-left p-2">Credits (₱)</th>
                  <th className="text-left p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.tag_id} className="border-b hover:bg-gray-50">
                    <td className="p-2 font-mono">{user.tag_id}</td>
                    <td className="p-2">{user.name}</td>
                    <td className="p-2">₱{user.credits}</td>
                    <td className="p-2">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => setSelectedUser(user)}
                          disabled={loading}
                        >
                          Manage Credits
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteUser(user.tag_id)}
                          disabled={loading}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 && (
              <p className="text-center py-4 text-gray-500">
                No users found. Click &quot;Initialize Database&quot; to add sample data.
              </p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
