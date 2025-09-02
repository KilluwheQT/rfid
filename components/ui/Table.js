'use client';

export default function Table({ 
  children, 
  className = '', 
  striped = false,
  hover = true,
  ...props 
}) {
  const baseClasses = 'w-full border-collapse';
  const stripedClasses = striped ? 'table-striped' : '';
  const classes = `${baseClasses} ${stripedClasses} ${className}`;
  
  return (
    <table className={classes} {...props}>
      {children}
    </table>
  );
}

export function TableHead({ children, className = '' }) {
  return (
    <thead className={`border-b border-gray-200 ${className}`}>
      {children}
    </thead>
  );
}

export function TableBody({ children, className = '' }) {
  return (
    <tbody className={className}>
      {children}
    </tbody>
  );
}

export function TableRow({ 
  children, 
  className = '', 
  hover = true,
  ...props 
}) {
  const hoverClasses = hover ? 'table-hover' : '';
  const classes = `border-b border-gray-100 ${hoverClasses} ${className}`;
  
  return (
    <tr className={classes} {...props}>
      {children}
    </tr>
  );
}

export function TableHeader({ 
  children, 
  className = '', 
  align = 'left',
  ...props 
}) {
  const alignClasses = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right'
  };
  
  const classes = `py-3 px-4 font-medium text-gray-900 ${alignClasses[align]} ${className}`;
  
  return (
    <th className={classes} {...props}>
      {children}
    </th>
  );
}

export function TableCell({ 
  children, 
  className = '', 
  align = 'left',
  ...props 
}) {
  const alignClasses = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right'
  };
  
  const classes = `py-3 px-4 ${alignClasses[align]} ${className}`;
  
  return (
    <td className={classes} {...props}>
      {children}
    </td>
  );
}
