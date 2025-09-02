'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOutUser } from '@/lib/auth';

const menuItems = {
  admin: [
    { href: '/admin', label: 'Dashboard', icon: '📊' }
  ],
  cashier: [
    { href: '/cashier', label: 'Dashboard', icon: '💰' }
  ],
  operator: [
    { href: '/operator', label: 'Dashboard', icon: '🎮' }
  ],
  guest: [
    { href: '/guest', label: 'My Credits', icon: '💳' }
  ]
};

export default function Sidebar() {
  const pathname = usePathname();
  const [userRole, setUserRole] = useState('');
  const [userName, setUserName] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Get user info from cookies
    const roleCookie = document.cookie.split('; ').find(row => row.startsWith('user-role='));
    if (roleCookie) {
      setUserRole(roleCookie.split('=')[1]);
    }
    
    // Set default user name based on role
    const roleNames = {
      admin: 'Administrator',
      cashier: 'Cashier',
      operator: 'Ride Operator', 
      guest: 'Guest User'
    };
    setUserName(roleNames[roleCookie?.split('=')[1]] || 'User');
  }, []);

  const items = menuItems[userRole] || [];

  const handleSignOut = async () => {
    try {
      await signOutUser();
      // Clear cookies
      document.cookie = 'auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
      document.cookie = 'user-role=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
      window.location.href = '/login';
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white/10 backdrop-blur-lg rounded-lg border border-white/20 text-white hover:bg-white/20 transition-all duration-200"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {isOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full w-72 bg-gradient-to-b from-primary-500 to-secondary-500 
        transform transition-all duration-300 ease-in-out z-50 shadow-2xl
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:static lg:z-auto lg:shadow-none
      `}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-white/20">
            <div className="flex items-center gap-3">
              <span className="text-2xl">✨</span>
              <div>
                <h1 className="text-xl font-bold text-white">FantasyLand</h1>
                <p className="text-primary-100 text-sm">RFID Management</p>
              </div>
            </div>
          </div>
          
          {/* User Info */}
          <div className="p-4 border-b border-white/20">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center border border-white/30">
                <span className="text-white font-semibold text-lg">
                  {userName?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold truncate">{userName}</p>
                <p className="text-primary-100 text-sm capitalize">{userRole}</p>
              </div>
            </div>
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {items.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`
                    flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group
                    ${isActive 
                      ? 'bg-white/20 text-white shadow-lg' 
                      : 'text-primary-100 hover:bg-white/10 hover:text-white'
                    }
                  `}
                >
                  <span className="text-xl group-hover:scale-110 transition-transform duration-200">{item.icon}</span>
                  <span className="font-medium">{item.label}</span>
                  {isActive && (
                    <div className="ml-auto w-2 h-2 bg-white rounded-full"></div>
                  )}
                </Link>
              );
            })}
          </nav>
          
          {/* Sign Out */}
          <div className="p-4 border-t border-white/20">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-primary-100 hover:bg-white/10 hover:text-white transition-all duration-200 group"
            >
              <span className="text-xl group-hover:scale-110 transition-transform duration-200">🚪</span>
              <span className="font-medium">Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
