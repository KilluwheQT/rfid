'use client';

export default function Select({ 
  children, 
  label,
  error,
  className = '',
  variant = 'default',
  ...props 
}) {
  const baseClasses = 'w-full px-4 py-3 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0';
  
  const variants = {
    default: 'border-gray-300 bg-white text-gray-900 focus:border-primary-500 focus:ring-primary-500/20',
    glass: 'border-white/30 bg-white/10 text-white focus:border-white/50 focus:ring-white/20',
    error: 'border-red-300 bg-red-50 text-red-900 focus:border-red-500 focus:ring-red-500/20'
  };
  
  const selectClasses = `
    ${baseClasses}
    ${error ? variants.error : variants[variant]}
    ${className}
  `;

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-semibold text-gray-700">
          {label}
        </label>
      )}
      <select className={selectClasses} {...props}>
        {children}
      </select>
      {error && (
        <p className="text-sm text-red-600 flex items-center gap-1">
          <span className="text-red-500">⚠</span>
          {error}
        </p>
      )}
    </div>
  );
}

export function SelectOption({ 
  children, 
  value, 
  className = '',
  ...props 
}) {
  return (
    <option value={value} className={className} {...props}>
      {children}
    </option>
  );
}
