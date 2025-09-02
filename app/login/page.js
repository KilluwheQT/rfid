'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signIn } from '@/lib/auth';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Demo mode bypass for testing
    const demoAccounts = {
      'admin': 'admin',
      'cashier': 'cashier', 
      'operator': 'operator',
      'guest': 'guest'
    };

    if (demoAccounts[username] && password === 'test123') {
      const role = demoAccounts[username];
      
      // Set demo cookies
      document.cookie = `auth-token=demo-token; path=/; max-age=86400`;
      document.cookie = `user-role=${role}; path=/; max-age=86400`;
      
      // Redirect based on role
      switch (role) {
        case 'admin':
          router.push('/admin');
          break;
        case 'cashier':
          router.push('/cashier');
          break;
        case 'operator':
          router.push('/operator');
          break;
        case 'guest':
          router.push('/guest');
          break;
        default:
          router.push('/');
      }
      setLoading(false);
      return;
    }

    try {
      const { user, role } = await signIn(username, password);
      
      // Set cookies for authentication
      document.cookie = `auth-token=${await user.getIdToken()}; path=/; max-age=86400`;
      document.cookie = `user-role=${role}; path=/; max-age=86400`;
      
      // Redirect based on role
      switch (role) {
        case 'admin':
          router.push('/admin');
          break;
        case 'cashier':
          router.push('/cashier');
          break;
        case 'operator':
          router.push('/operator');
          break;
        case 'guest':
          router.push('/guest');
          break;
        default:
          router.push('/');
      }
    } catch (error) {
      setError('Invalid credentials. Use demo accounts: admin, cashier, operator, or guest with password: test123');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (username, password) => {
    setUsername(username);
    setPassword(password);
    // Trigger login after state update
    setTimeout(() => {
      handleLogin({ preventDefault: () => {} });
    }, 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
            FantasyLand
          </h1>
          <p className="text-gray-600 mt-2">RFID Management System</p>
        </div>

        {/* Login Form */}
        <Card>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-900">Welcome Back</h2>
              <p className="text-gray-600 mt-1">Sign in to your account</p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            <Input
              label="Username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
            />

            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />

            <Button
              type="submit"
              className="w-full"
              loading={loading}
              disabled={!username || !password}
            >
              Sign In
            </Button>
          </form>

          {/* Quick Login Demo */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-center text-sm text-gray-600 mb-4">
              Quick login for demo:
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => quickLogin('admin', 'test123')}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-xs hover:bg-gray-50 transition-colors duration-200"
              >
                Admin
              </button>
              <button
                onClick={() => quickLogin('cashier', 'test123')}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-xs hover:bg-gray-50 transition-colors duration-200"
              >
                Cashier
              </button>
              <button
                onClick={() => quickLogin('operator', 'test123')}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-xs hover:bg-gray-50 transition-colors duration-200"
              >
                Operator
              </button>
              <button
                onClick={() => quickLogin('guest', 'test123')}
                className="px-2 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-xs hover:bg-gray-50 transition-colors duration-200"
              >
                Guest
              </button>
            </div>
          </div>

          <div className="mt-6 text-center">
            <p className="text-gray-600 text-sm">
              Contact an administrator to create your account
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
