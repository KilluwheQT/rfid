import { NextResponse } from 'next/server';

export function middleware(request) {
  const { pathname } = request.nextUrl;
  
  // Public routes that don't require authentication
  const publicRoutes = ['/login', '/'];
  
  // Role-based protected routes
  const protectedRoutes = {
    '/admin': ['admin'],
    '/cashier': ['admin', 'cashier'],
    '/operator': ['admin', 'operator'],
    '/guest': ['admin', 'cashier', 'operator', 'guest']
  };

  // Check if route is public
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Check if route requires authentication
  const matchedRoute = Object.keys(protectedRoutes).find(route => 
    pathname.startsWith(route)
  );

  if (matchedRoute) {
    // Get user token from cookies
    const token = request.cookies.get('auth-token')?.value;
    const userRole = request.cookies.get('user-role')?.value;

    if (!token || !userRole) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Check if user role has access to this route
    const allowedRoles = protectedRoutes[matchedRoute];
    if (!allowedRoles.includes(userRole)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
};
