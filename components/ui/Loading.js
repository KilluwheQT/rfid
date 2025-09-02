'use client';

export default function Loading({ 
  variant = 'spinner', 
  size = 'md', 
  className = '',
  text = 'Loading...' 
}) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  const variants = {
    spinner: (
      <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-primary-500 ${sizes[size]} ${className}`} />
    ),
    dots: (
      <div className={`flex space-x-1 ${className}`}>
        <div className={`${sizes[size]} bg-primary-500 rounded-full animate-bounce`} style={{ animationDelay: '0ms' }} />
        <div className={`${sizes[size]} bg-primary-500 rounded-full animate-bounce`} style={{ animationDelay: '150ms' }} />
        <div className={`${sizes[size]} bg-primary-500 rounded-full animate-bounce`} style={{ animationDelay: '300ms' }} />
      </div>
    ),
    pulse: (
      <div className={`${sizes[size]} bg-primary-500 rounded-full animate-pulse ${className}`} />
    ),
    shimmer: (
      <div className={`${sizes[size]} loading-shimmer rounded-lg ${className}`} />
    )
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      {variants[variant]}
      {text && (
        <p className="text-sm text-gray-600 animate-pulse">{text}</p>
      )}
    </div>
  );
}

export function LoadingSpinner({ size = 'md', className = '' }) {
  return <Loading variant="spinner" size={size} className={className} text="" />;
}

export function LoadingDots({ size = 'md', className = '' }) {
  return <Loading variant="dots" size={size} className={className} text="" />;
}

export function LoadingPulse({ size = 'md', className = '' }) {
  return <Loading variant="pulse" size={size} className={className} text="" />;
}

export function LoadingShimmer({ size = 'md', className = '' }) {
  return <Loading variant="shimmer" size={size} className={className} text="" />;
}
