export { default } from 'next-auth/middleware';

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/api/fuel-types/:path*',
    '/api/tanks/:path*',
    '/api/pumps/:path*',
    '/api/nozzles/:path*',
    '/api/purchases/:path*',
    '/api/sales/:path*',
    '/api/shifts/:path*',
    '/api/expenses/:path*',
    '/api/reports/:path*',
  ],
};
