'use client';

export default function Tabs({ 
  tabs, 
  activeTab, 
  onTabChange, 
  className = '',
  variant = 'default'
}) {
  const baseClasses = 'flex space-x-1 p-1 rounded-lg w-fit';
  
  const variants = {
    default: 'bg-gray-100',
    glass: 'bg-white/10 backdrop-blur-lg border border-white/20'
  };
  
  const classes = `${baseClasses} ${variants[variant]} ${className}`;
  
  return (
    <div className={classes}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`px-4 py-2 rounded-md font-medium transition-all duration-200 ${
            activeTab === tab.id
              ? variant === 'glass' 
                ? 'bg-white/20 text-white shadow-sm' 
                : 'bg-white text-primary-600 shadow-sm'
              : variant === 'glass'
                ? 'text-white/80 hover:text-white hover:bg-white/10'
                : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({ 
  children, 
  isActive, 
  className = '' 
}) {
  if (!isActive) return null;
  
  return (
    <div className={`animate-fade-in ${className}`}>
      {children}
    </div>
  );
}
